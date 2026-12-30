import Opt from '../../../model/opt.js'
import {buildFinalQueryComponentConfig} from '../../mapping.js'
import {isRelativeDateExpression, parseRelativeDateDuration} from '../../../util/relative-date.js'
import * as util from '../../../util/util.js'

/**
 * URL 比较符别名，与 Opt 的键名保持一致（小写）
 * 例如: ge -> '>='、nlike -> 'nlike'
 */
const OP_ALIAS_TO_OPT = {
    eq: Opt.EQ,
    ne: Opt.NE,
    gt: Opt.GT,
    ge: Opt.GE,
    lt: Opt.LT,
    le: Opt.LE,
    like: Opt.LIKE,
    llike: Opt.LLIKE,
    rlike: Opt.RLIKE,
    nlike: Opt.NLIKE,
    null: Opt.NULL,
    nnull: Opt.NNULL,
    empty: Opt.EMPTY,
    nempty: Opt.NEMPTY,
    // 以下为多值比较符，URL 暂不支持，识别后忽略
    in: Opt.IN,
    nin: Opt.NIN,
    btw: Opt.BTW,
    between: Opt.BTW
}

const NULL_OPTS = [Opt.NULL, Opt.NNULL, Opt.EMPTY, Opt.NEMPTY]
const MULTI_VALUE_OPTS = [Opt.IN, Opt.NIN, Opt.BTW]
const SCALAR_OPTS = [Opt.EQ, Opt.NE, Opt.GT, Opt.GE, Opt.LT, Opt.LE, Opt.LIKE, Opt.LLIKE, Opt.RLIKE, Opt.NLIKE]
const SCALAR_ALLOWED = new Set([...SCALAR_OPTS, ...NULL_OPTS])
// 输入列组件: 值含英文逗号时转换为 IN
const COMMA_IN_COLUMN_COMPONENTS = new Set(['FastTableColumn', 'FastTableColumnInput', 'FastTableColumnTextarea'])

function isNullOpt(opt) {
    return NULL_OPTS.includes(opt)
}

function isMultiValueOpt(opt) {
    return MULTI_VALUE_OPTS.includes(opt)
}

function isFilterableColumn(columnConfig, col) {
    if (!col || !util.isObject(columnConfig) || !Object.prototype.hasOwnProperty.call(columnConfig, col)) {
        return false
    }
    const column = columnConfig[col]
    const customConfig = column && column.customConfig
    if (!customConfig) {
        return false
    }
    return customConfig.filter !== false && customConfig.dynamicFilter !== false
}

/**
 * 解析 URL key
 * 1. 精确列名优先（兼容 prop 本身含点号）
 * 2. 否则按最后一个点拆分为 col.op
 * @return {{col: string, opt: (string|null)}|null}
 */
function resolveFilterKey(key, columnConfig) {
    if (isFilterableColumn(columnConfig, key)) {
        return {col: key, opt: Opt.EQ}
    }
    const dotIndex = key.lastIndexOf('.')
    if (dotIndex <= 0) {
        return null
    }
    const col = key.substring(0, dotIndex)
    if (!isFilterableColumn(columnConfig, col)) {
        return null
    }
    const alias = key.substring(dotIndex + 1)
    const opt = OP_ALIAS_TO_OPT[alias]
    return {col, opt: opt || null}
}

function isMultipleComponent(filter) {
    return filter.component === 'fast-checkbox-group' || (filter.component === 'fast-select' && filter.props && filter.props.multiple === true)
}

function isOptAllowed(filter, opt) {
    if (isNullOpt(opt)) {
        return true
    }
    if (isMultiValueOpt(opt)) {
        return false
    }
    if (filter.component === 'fast-select' || filter.component === 'fast-checkbox-group') {
        return opt === Opt.EQ
    }
    if (filter.component === 'fast-table-date-filter') {
        // 日期列支持 eq；同时兼容存筛写法 lt/le + 时长(如 ?createTime.lt=1d)
        return opt === Opt.EQ || opt === Opt.LT || opt === Opt.LE
    }
    if (filter.component === 'el-time-picker') {
        return opt === Opt.EQ
    }
    return SCALAR_ALLOWED.has(opt)
}

function coerceValue(text, filter, columnComponentName) {
    if (columnComponentName === 'FastTableColumnNumber') {
        const num = Number(text)
        return Number.isFinite(num) ? num : undefined
    }
    if (columnComponentName === 'FastTableColumnSwitch' || columnComponentName === 'FastTableColumnSelect') {
        const options = filter.props && filter.props.options
        if (util.isArray(options)) {
            const matched = options.find(option => util.toStr(option.value) === text)
            if (matched) {
                return matched.value
            }
        }
        return text
    }
    return text
}

function valuesEqual(val1, val2) {
    if (util.isArray(val1) || util.isArray(val2)) {
        if (!util.isArray(val1) || !util.isArray(val2) || val1.length !== val2.length) {
            return false
        }
        return val1.every((item, index) => util.toStr(item) === util.toStr(val2[index]))
    }
    return util.toStr(val1) === util.toStr(val2)
}

function validateSingleCond(filter, expectedOpt, expectedVal) {
    const conds = filter.getConds()
    return util.isArray(conds) && conds.length === 1
        && conds[0].opt === expectedOpt
        && valuesEqual(conds[0].val, expectedVal)
}

/**
 * 按列类型设置内部 opt/val，并通过 getConds() 回算校验实际生效条件
 * @return {FilterComponentConfig|null}
 */
function normalizeAndValidate(filter, requestedOpt, rawVal, columnComponentName) {
    if (!isOptAllowed(filter, requestedOpt)) {
        return null
    }
    if (isNullOpt(requestedOpt)) {
        filter.opt = requestedOpt
        filter.val = null
        return filter.isEffective() ? filter : null
    }

    const text = util.isString(rawVal) ? rawVal.trim() : util.toStr(rawVal)
    if (text === '') {
        return null
    }

    if (filter.component === 'fast-table-date-filter') {
        if (requestedOpt !== Opt.EQ) {
            // 兼容存筛语法: ?createTime.lt=1d 等价于 ?createTime=<1d
            const relative = (requestedOpt === Opt.LT || requestedOpt === Opt.LE)
                ? parseRelativeDateDuration(text)
                : null
            if (!relative) {
                return null
            }
            filter.opt = Opt.BTW
            filter.val = relative.expression
            return filter.isEffective() ? filter : null
        }
        filter.opt = Opt.BTW
        if (isRelativeDateExpression(text)) {
            filter.val = text
            return filter.isEffective() ? filter : null
        }
        filter.val = [text, text]
        if (!filter.isEffective()) {
            return null
        }
        const conds = filter.getConds()
        if (util.isArray(conds) && conds.length === 2
            && conds[0].opt === Opt.GE && conds[1].opt === Opt.LE
            && valuesEqual(conds[0].val, text) && valuesEqual(conds[1].val, text)) {
            return filter
        }
        return null
    }

    if (filter.component === 'el-time-picker') {
        if (requestedOpt !== Opt.EQ) {
            return null
        }
        filter.opt = Opt.BTW
        filter.val = [text, text]
        if (!filter.isEffective()) {
            return null
        }
        const conds = filter.getConds()
        if (util.isArray(conds) && conds.length === 2
            && conds[0].opt === Opt.GE && conds[1].opt === Opt.LE
            && valuesEqual(conds[0].val, text) && valuesEqual(conds[1].val, text)) {
            return filter
        }
        return null
    }

    if (filter.component === 'fast-select' || filter.component === 'fast-checkbox-group') {
        if (requestedOpt !== Opt.EQ) {
            return null
        }
        const coerced = coerceValue(text, filter, columnComponentName)
        if (util.isUndefined(coerced)) {
            return null
        }
        const multiple = isMultipleComponent(filter)
        filter.opt = multiple ? Opt.IN : Opt.EQ
        filter.val = multiple ? [coerced] : coerced
        if (!filter.isEffective()) {
            return null
        }
        const conds = filter.getConds()
        if (!util.isArray(conds) || conds.length !== 1) {
            return null
        }
        if (multiple) {
            return conds[0].opt === Opt.IN && util.isArray(conds[0].val) && conds[0].val.length === 1
            && valuesEqual(conds[0].val[0], coerced) ? filter : null
        }
        return conds[0].opt === Opt.EQ && valuesEqual(conds[0].val, coerced) ? filter : null
    }

    // el-input 及未知控件，按标量比较符处理
    if (!SCALAR_ALLOWED.has(requestedOpt)) {
        return null
    }
    // 输入列: 值含英文逗号时转换为 IN, 与列组件 condMapFn 保持一致
    if ((requestedOpt === Opt.EQ || requestedOpt === Opt.LIKE) && COMMA_IN_COLUMN_COMPONENTS.has(columnComponentName)) {
        const commaValues = util.splitCommaValues(text)
        if (commaValues) {
            filter.opt = Opt.IN
            filter.val = commaValues
            if (!filter.isEffective()) {
                return null
            }
            const conds = filter.getConds()
            if (util.isArray(conds) && conds.length === 1
                && conds[0].opt === Opt.IN && valuesEqual(conds[0].val, commaValues)) {
                return filter
            }
            return null
        }
    }
    const coerced = coerceValue(text, filter, columnComponentName)
    if (util.isUndefined(coerced)) {
        return null
    }
    filter.opt = requestedOpt
    filter.val = coerced
    if (!filter.isEffective()) {
        return null
    }
    if (validateSingleCond(filter, requestedOpt, coerced)) {
        return filter
    }
    // 仅等值支持用 '=' 前缀转义输入语法彩蛋，避免字面值被 condMapFn 改写
    if (requestedOpt === Opt.EQ) {
        filter.val = '=' + coerced
        if (validateSingleCond(filter, Opt.EQ, coerced)) {
            return filter
        }
    }
    return null
}

function buildDynamicFilter(tableOption, columnConfig, col) {
    const column = columnConfig[col]
    const {tableColumnComponentName, customConfig} = column
    const filter = buildFinalQueryComponentConfig(customConfig, tableColumnComponentName, 'dynamic', tableOption)
    return {filter, columnComponentName: tableColumnComponentName}
}

/**
 * 解析地址栏 query 为动筛条件。
 * 只做单向透传: 任何无法识别的条件都跳过, 不抛异常, 不影响表格其它功能。
 * @param {Object} query 路由 query
 * @param {FastTableOption} tableOption
 * @param {Object} columnConfig 表格列配置
 * @return {Promise<{filters: Array, skipped: Array, consumed: Array}>}
 */
export async function parseFiltersFromQuery(query, tableOption, columnConfig) {
    const filters = []
    const skipped = []
    const consumed = []
    if (!util.isObject(query) || !util.isObject(columnConfig)) {
        return {filters, skipped, consumed}
    }
    for (const [key, rawVal] of Object.entries(query)) {
        try {
            const resolved = resolveFilterKey(key, columnConfig)
            if (!resolved) {
                // 未知业务参数，静默忽略
                continue
            }
            if (!resolved.opt) {
                console.warn(`[FastTable] 无法识别的动筛比较符，已忽略: ${key}`)
                skipped.push({key, value: rawVal, reason: 'unknown-opt'})
                continue
            }
            if (isMultiValueOpt(resolved.opt)) {
                console.warn(`[FastTable] URL 暂不支持多值比较符，已忽略: ${key}`)
                skipped.push({key, value: rawVal, reason: 'multi-value-opt'})
                continue
            }
            const rawValues = util.isArray(rawVal) ? rawVal : [rawVal]
            for (const [index, raw] of rawValues.entries()) {
                if (util.isUndefined(raw) || util.isNull(raw)) {
                    continue
                }
                if (!util.isSampleType(raw)) {
                    console.warn(`[FastTable] URL 动筛条件值类型不支持，已忽略: ${key}`)
                    skipped.push({key, value: raw, reason: 'invalid-value'})
                    continue
                }
                const {filter, columnComponentName} = buildDynamicFilter(tableOption, columnConfig, resolved.col)
                const normalized = normalizeAndValidate(filter, resolved.opt, raw, columnComponentName)
                if (!normalized) {
                    console.warn(`[FastTable] URL 动筛条件无法应用到该列，已忽略: ${key}=${raw}`)
                    skipped.push({key, value: raw, reason: 'invalid-value'})
                    continue
                }
                await normalized.updateCondMsg()
                filters.push(normalized)
                consumed.push({key, index})
            }
        } catch (err) {
            console.error(`[FastTable] 解析 URL 动筛条件失败: ${key}`, err)
            skipped.push({key, value: rawVal, reason: 'exception'})
        }
    }
    return {filters, skipped, consumed}
}

/**
 * 解析原生地址栏 search 为 query 对象，重复 key 转为数组
 * @param {string} search 例如: ?name=大乔&age=18&age=20
 * @return {Object}
 */
export function parseSearchToQuery(search) {
    const query = {}
    const params = new URLSearchParams(util.isString(search) ? search : '')
    params.forEach((value, key) => {
        if (util.isUndefined(query[key])) {
            query[key] = value
        } else if (util.isArray(query[key])) {
            query[key].push(value)
        } else {
            query[key] = [query[key], value]
        }
    })
    return query
}


// 同一页面并发挂载的表格共享一次清理，避免不同表格的 replace 互相覆盖。
const pendingCleanups = new WeakMap()

export function readFilterQuery(router) {
    const routed = !!router?.currentRoute
    if (!routed && (typeof window === 'undefined' || !window.location)) {
        return null
    }
    const owner = routed ? router : window
    const current = () => routed
        ? router.currentRoute.value || router.currentRoute
        : window.location.href
    const source = current()
    const query = routed ? {...source.query} : parseSearchToQuery(window.location.search)
    let batch = pendingCleanups.get(owner)
    if (!batch || batch.source !== source) {
        batch = {source, pending: 0, removed: new Map()}
        pendingCleanups.set(owner, batch)
    }
    batch.pending++
    return {
        query,
        async finish(consumed) {
            for (const {key, index} of consumed) {
                if (!batch.removed.has(key)) {
                    batch.removed.set(key, new Set())
                }
                batch.removed.get(key).add(index)
            }
            if (--batch.pending || pendingCleanups.get(owner) !== batch) {
                return
            }
            pendingCleanups.delete(owner)
            if (!batch.removed.size || current() !== source) {
                return
            }
            if (routed) {
                for (const [key, indices] of batch.removed) {
                    const values = query[key]
                    const rest = Array.isArray(values) ? values.filter((_, i) => !indices.has(i)) : []
                    if (rest.length) {
                        query[key] = rest
                    } else {
                        delete query[key]
                    }
                }
                const failure = await router.replace({path: source.path, query, hash: source.hash})
                if (failure instanceof Error) {
                    throw failure
                }
            } else {
                // 保留其他参数的原始编码、顺序及重复项。
                const counts = new Map()
                const rest = window.location.search.slice(1).split('&').filter(part => {
                    const key = new URLSearchParams(part).keys().next().value
                    const index = counts.get(key) || 0
                    counts.set(key, index + 1)
                    return !batch.removed.get(key)?.has(index)
                })
                const url = new URL(source)
                url.search = rest.join('&')
                window.history.replaceState(window.history.state, '', url.href)
            }
        }
    }
}
