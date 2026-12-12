import {isUndefined, merge, ternary} from "../../util/util";
import Cond from '../../model/cond.js'
import Opt from '../../model/opt.js'
import { t } from '../../i18n/index.js'
import dayjs from 'dayjs'
import {isRelativeDateExpression, resolveRelativeDateExpression} from '../../util/relative-date.js'

const DEFAULT_DATE_FORMAT = 'YYYY-MM-DD'
const DEFAULT_DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'
const defaultQueryConfigFn = () => {
    return {
        component: 'fast-table-date-filter',
        opt: Opt.BTW,
        val: [], // 默认值
        props: {
            type: `daterange`,
            clearable: true,
            valueFormat: DEFAULT_DATE_FORMAT,
            // (易用性提升)
            shortcuts: [{
                text: t('crud.filter.date.recent1h'),
                relativeExpr: '<1h'
            }, {
                text: t('crud.filter.date.recent1m'),
                relativeExpr: '<1m'
            }, {
                text: t('crud.filter.date.recent1d'),
                relativeExpr: '<1d'
            }, {
                text: t('crud.filter.date.recent1w'),
                relativeExpr: '<1w'
            }, {
                text: t('crud.filter.date.recent1M'),
                relativeExpr: '<1M'
            }, {
                text: t('crud.filter.date.recent3M'),
                relativeExpr: '<3M'
            }, {
                text: t('crud.filter.date.recent1y'),
                relativeExpr: '<1y'
            }]
        },
        condMapFn: (cond) => {
            const conds = []
            const [start, end] = cond.val
            if (start) {
                conds.push(new Cond(cond.col, Opt.GE, start))
            }
            if (end) {
                conds.push(new Cond(cond.col, Opt.LE, end))
            }
            return conds
        }
    }
}

const defaultEditConfig = {
    component: 'el-date-picker',
    opt: Opt.BTW,
    val: null, // 默认值
    props: {
        type: "date",
        clearable: true,
        valueFormat: DEFAULT_DATE_FORMAT,
        class: 'fc-table-inline-edit-component',
        editable: true,
        rules: []
    }
}

export default {
    query: (config, type) => {
        const defaultQueryConfig = defaultQueryConfigFn()
        let val = defaultQueryConfig.val;
        const {props: {defaultVal, ...validProps} = {}} = config
        const {type: dateType = 'date'} = validProps;
        if (type === 'quick') {
            val = ternary(isUndefined(defaultVal), val, defaultVal);
        }
        if (type === 'dynamic' || type === 'stored') {
            validProps.teleported = false // 防止动筛二选时popover关闭
        }
        const {valueFormat} = validProps;
        if (config.props.type === 'datetime') {
            if (isUndefined(valueFormat)) {
                validProps.valueFormat = DEFAULT_DATETIME_FORMAT;
            }
            // 限定时分秒的默认区间值(易用性提升)
            validProps.defaultTime = [
                new Date(0, 0, 0, 0, 0 ,0, 0),
                new Date(0, 0, 0, 23, 59, 59, 999)]
        }
        config.val = val;
        config.props = {
            ...validProps,
            type: `${dateType}range`
        }
        const finalConfig = merge(config, defaultQueryConfig, true, false)
        const originalCondMapFn = finalConfig.condMapFn
        const finalValueFormat = finalConfig.props.valueFormat
            || (dateType === 'datetime' ? DEFAULT_DATETIME_FORMAT : DEFAULT_DATE_FORMAT)
        finalConfig.condMapFn = (cond) => {
            if (typeof cond.val === 'string' && !isRelativeDateExpression(cond.val)) {
                return []
            }
            if (!isRelativeDateExpression(cond.val)) {
                return originalCondMapFn(cond)
            }
            const range = resolveRelativeDateExpression(cond.val)
            return [
                new Cond(cond.col, Opt.GE, dayjs(range.start).format(finalValueFormat)),
                new Cond(cond.col, Opt.LE, dayjs(range.end).format(finalValueFormat))
            ]
        }
        return finalConfig
    },
    edit: (config, type) => {
        const {label, props: {defaultVal, ...validProps} = {}} = config;
        const {rules = []} = validProps;
        // 如果含有值不为false的required属性, 则将其转换为rules规则添加到props中
        if (validProps.hasOwnProperty('required') && validProps.required !== false) {
            rules.push({required: true, message: `${t('crud.form.required')}: ${label}`})
        }
        config.val = ternary(isUndefined(defaultVal), defaultEditConfig.val, defaultVal);
        const {valueFormat} = validProps;
        if (config.props.type === 'datetime' && isUndefined(valueFormat)) {
            validProps.valueFormat = DEFAULT_DATETIME_FORMAT;
        }
        config.props = {
            ...validProps,
            rules: rules
        }
        return merge(config, defaultEditConfig, true, false)
    }
}
