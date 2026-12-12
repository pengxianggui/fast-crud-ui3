import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'
import FastTableDateFilter from '../../../packages/components/table-column-date-picker/src/fast-table-date-filter.vue'
import datePickerConfig from '../../../packages/components/table-column-date-picker/config.js'
import FilterComponentConfig from '../../../packages/model/filterComponentConfig.js'
import FastTableOption from '../../../packages/model/fastTableOption.js'
import Opt from '../../../packages/model/opt.js'
import {
    buildFilterGroups,
    setCustomFilterGroups
} from '../../../packages/components/table/src/util.js'
import {getFromLocalStorage} from '../../../packages/util/cache.js'
import PageQuery from '../../../packages/model/pageQuery.js'

class MemoryStorage {
    constructor() {
        this.items = new Map()
    }

    setItem(key, value) {
        this.items.set(key, String(value))
    }

    getItem(key) {
        return this.items.has(key) ? this.items.get(key) : null
    }

    removeItem(key) {
        this.items.delete(key)
    }
}

function createDateFilter(type = 'datetime') {
    const config = datePickerConfig.query({
        col: 'createTime',
        label: 'Create Time',
        props: {type}
    }, 'dynamic')
    return new FilterComponentConfig({...config, type: 'dynamic'})
}

function createOption() {
    return new FastTableOption({
        id: 'relative-date-filter-test',
        baseUrl: '/test',
        style: {size: 'default'}
    })
}

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-12T12:00:00+08:00'))
    vi.stubGlobal('localStorage', new MemoryStorage())
    vi.stubGlobal('sessionStorage', new MemoryStorage())
})

afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

describe('FastTableDateFilter', () => {
    it('保留日期区间并暴露相对快捷项', () => {
        const config = datePickerConfig.query({
            col: 'createTime',
            label: 'Create Time',
            props: {type: 'datetime'}
        }, 'dynamic')

        expect(config.component).toBe('fast-table-date-filter')
        expect(config.props.shortcuts.map(item => item.relativeExpr)).toEqual([
            '<1h', '<1m', '<1d', '<1w', '<1M', '<3M', '<1y'
        ])
    })

    it('DatePicker 快捷键通过包装控件直接生成相对表达式', () => {
        const selectRelativeExpression = vi.fn()
        const mapped = FastTableDateFilter.computed.mappedShortcuts.call({
            shortcuts: [
                {text: 'Recent 1h', relativeExpr: '<1h'},
                {text: 'Custom', value: () => ['a', 'b']}
            ],
            selectRelativeExpression
        })

        expect(mapped[0].value()).toBeNull()
        mapped[0].onClick()
        expect(selectRelativeExpression).toHaveBeenCalledWith('<1h')
        expect(mapped[1].value()).toEqual(['a', 'b'])
    })

    it('相对状态可以根据外部表达式恢复', () => {
        const data = FastTableDateFilter.data.call({modelValue: '<=2h'})
        expect(data.relativeMode).toBe(true)
        expect(data.lastRelativeExpression).toBe('<2h')

        const context = {
            ...data,
            modelValue: '<2h',
            $attrs: {type: 'datetimerange', valueFormat: 'YYYY-MM-DD HH:mm:ss'}
        }
        expect(FastTableDateFilter.methods.resolveCurrentModelValue.call(context)).toEqual([
            '2026-12-12 10:00:00',
            '2026-12-12 12:00:00'
        ])
    })

    it('普通输入仅提交合法的相对时间表达式', () => {
        const emit = vi.fn()
        const context = {
            lastRelativeExpression: '<1h',
            $emit: emit
        }

        FastTableDateFilter.methods.handleRelativeInput.call(context, '< 2h')
        expect(context.lastRelativeExpression).toBe('<2h')
        expect(emit).toHaveBeenCalledWith('update:modelValue', '<2h')

        emit.mockClear()
        FastTableDateFilter.methods.handleRelativeInput.call(context, '<23')
        expect(emit).toHaveBeenCalledWith('update:modelValue', '<23')
        expect(context.lastRelativeExpression).toBe('<2h')
    })

    it('父级重置清空本地草稿，切回相对模式不会恢复旧表达式', () => {
        const context = {
            relativeMode: true,
            relativeInputValue: '<23M',
            lastRelativeExpression: '<23M',
            $emit: vi.fn()
        }

        FastTableDateFilter.watch.modelValue.call(context, [])
        expect(context).toMatchObject({
            relativeMode: false,
            relativeInputValue: '',
            lastRelativeExpression: ''
        })

        FastTableDateFilter.methods.toggleMode.call(context)
        expect(context).toMatchObject({
            relativeMode: true,
            relativeInputValue: ''
        })
        expect(context.$emit).not.toHaveBeenCalled()
    })
})

describe('相对日期查询与存筛', () => {
    it('查询条件按请求时刻滚动解析，界面标签保留表达式', async () => {
        const filter = createDateFilter()
        filter.val = '<2h'
        await filter.updateCondMsg()

        expect(filter.condMsg).toBe('Create Time <2h')
        expect(filter.getConds().map(cond => cond.toJSON?.() || ({col: cond.col, opt: cond.opt, val: cond.val}))).toEqual([
            {col: 'createTime', opt: Opt.GE, val: '2026-12-12 10:00:00'},
            {col: 'createTime', opt: Opt.LE, val: '2026-12-12 12:00:00'}
        ])

        vi.setSystemTime(new Date('2026-12-12T13:30:00+08:00'))
        const laterConds = filter.getConds()
        expect(laterConds[0].val).toBe('2026-12-12 11:30:00')
        expect(laterConds[1].val).toBe('2026-12-12 13:30:00')
    })

    it('非法表达式不产生查询条件', async () => {
        for (const value of ['<23', '>23m']) {
            const filter = createDateFilter()
            filter.val = value

            expect(filter.isEffective()).toBe(false)
            expect(filter.getConds()).toEqual([])
            await filter.updateCondMsg()
            expect(filter.disabled).toBe(true)
        }
    })

    it('存筛持久化 Jira 风格格式并在加载时恢复表达式', () => {
        const option = createOption()
        const filter = createDateFilter()
        filter.val = '<2h'

        setCustomFilterGroups(option, [{
            label: 'Recent two hours',
            filters: [filter]
        }])

        expect(getFromLocalStorage(`STORED_CONDS:${option.id}`)).toEqual([{
            label: 'Recent two hours',
            conds: [{
                col: 'createTime',
                opt: '<',
                val: '2h'
            }]
        }])

        const columnConfig = {
            createTime: {
                tableColumnComponentName: 'FastTableColumnDatePicker',
                customConfig: {
                    col: 'createTime',
                    label: 'Create Time',
                    props: {type: 'datetime'}
                }
            }
        }
        const groups = buildFilterGroups(option, columnConfig, [{
            label: 'Recent two hours',
            conds: [{col: 'createTime', opt: '<', val: '2h'}]
        }], false)

        expect(groups[0].filters[0]).toMatchObject({
            component: 'fast-table-date-filter',
            opt: Opt.BTW,
            val: '<2h'
        })
    })

    it('旧的绝对区间存筛保持原行为', () => {
        const option = createOption()
        const columnConfig = {
            createTime: {
                tableColumnComponentName: 'FastTableColumnDatePicker',
                customConfig: {
                    col: 'createTime',
                    label: 'Create Time',
                    props: {type: 'datetime'}
                }
            }
        }
        const absoluteRange = ['2026-12-01 00:00:00', '2026-12-02 00:00:00']
        const groups = buildFilterGroups(option, columnConfig, [{
            label: 'Absolute',
            conds: [{col: 'createTime', opt: Opt.BTW, val: absoluteRange}]
        }], false)

        expect(groups[0].filters[0]).toMatchObject({
            opt: Opt.BTW,
            val: absoluteRange
        })
    })

    it('非日期筛选不会误转义同样格式的文本值', () => {
        const option = createOption()
        const textFilter = new FilterComponentConfig({
            component: 'el-input',
            col: 'remark',
            label: 'Remark',
            opt: Opt.LE,
            val: '<=1h',
            type: 'dynamic',
            props: {}
        })

        setCustomFilterGroups(option, [{
            label: 'Text',
            filters: [textFilter]
        }])

        expect(getFromLocalStorage(`STORED_CONDS:${option.id}`)[0].conds[0]).toEqual({
            col: 'remark',
            opt: Opt.LE,
            val: '<=1h'
        })
    })

    it('非法的相对时间存筛标记为不兼容', () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
        const option = createOption()
        const columnConfig = {
            createTime: {
                tableColumnComponentName: 'FastTableColumnDatePicker',
                customConfig: {
                    col: 'createTime',
                    label: 'Create Time',
                    props: {type: 'datetime'}
                }
            }
        }
        const groups = buildFilterGroups(option, columnConfig, [{
            label: 'Invalid',
            conds: [{col: 'createTime', opt: '<', val: '0h'}]
        }], false)

        expect(groups[0].compatible).toBe(false)
        expect(groups[0].filters).toEqual([])
        consoleError.mockRestore()
    })

    it('动筛会话缓存保留相对表达式', async () => {
        const option = createOption()
        const filter = createDateFilter()
        filter.val = '<5m'
        const columnConfig = {
            createTime: {
                tableColumnComponentName: 'FastTableColumnDatePicker',
                customConfig: {
                    col: 'createTime',
                    label: 'Create Time',
                    props: {type: 'datetime'}
                }
            }
        }

        Table.methods.stashFilter.call({
            option,
            quickFilters: [],
            easyFilters: [],
            dynamicFilters: [filter],
            storedLabels: [],
            columnOrderState: {},
            pageQuery: new PageQuery(1, 10)
        })

        const restored = {
            option,
            pageQuery: new PageQuery(1, 10),
            columnConfig,
            quickFilters: [],
            easyFilters: [],
            dynamicFilters: [],
            storedLabels: [],
            columnOrderState: {},
            buildOrder: Table.methods.buildOrder
        }
        await Table.methods.popStashFilter.call(restored)

        expect(restored.dynamicFilters[0]).toMatchObject({
            component: 'fast-table-date-filter',
            val: '<5m'
        })
        expect(restored.dynamicFilters[0].condMsg).toBe('Create Time <5m')
    })
})
