import dayjs from 'dayjs'
import Opt from '../model/opt.js'

const RELATIVE_DATE_EXPRESSION_RE = /^<\s*([1-9]\d*)\s*([mhdwMy])$/
const RELATIVE_DATE_EXPRESSION_LEGACY_RE = /^<=\s*([1-9]\d*)\s*([mhdwMy])$/
const RELATIVE_DATE_DURATION_RE = /^\s*([1-9]\d*)\s*([mhdwMy])\s*$/

const DAYJS_UNITS = Object.freeze({
    m: 'minute',
    h: 'hour',
    d: 'day',
    w: 'week',
    M: 'month',
    y: 'year'
})

function buildParsedRelativeDate(amount, unit) {
    const numericAmount = Number(amount)
    if (!Number.isSafeInteger(numericAmount)) {
        return null
    }
    return {
        amount: numericAmount,
        unit,
        duration: `${numericAmount}${unit}`,
        expression: `<${numericAmount}${unit}`
    }
}

/**
 * 解析“最近 N 个时间单位”表达式。
 * 规范格式为 <N单位，旧版 <=N单位 继续兼容并规范化为 <N单位。
 * 单位区分大小写: m=分钟, M=自然月。
 */
export function parseRelativeDateExpression(value) {
    if (typeof value !== 'string') {
        return null
    }
    const match = value.trim().match(RELATIVE_DATE_EXPRESSION_RE)
        || value.trim().match(RELATIVE_DATE_EXPRESSION_LEGACY_RE)
    return match ? buildParsedRelativeDate(match[1], match[2]) : null
}

/**
 * 解析存筛中与 Opt.LT 或旧版 Opt.LE 配对的时间段值，例如 {opt: '<', val: '1h'} 中的 "1h"。
 */
export function parseRelativeDateDuration(value) {
    if (typeof value !== 'string') {
        return null
    }
    const match = value.match(RELATIVE_DATE_DURATION_RE)
    return match ? buildParsedRelativeDate(match[1], match[2]) : null
}

export function isRelativeDateExpression(value) {
    return parseRelativeDateExpression(value) !== null
}

export function isRelativeDateDuration(value) {
    return parseRelativeDateDuration(value) !== null
}

export function normalizeRelativeDateExpression(value) {
    return parseRelativeDateExpression(value)?.expression || null
}

/**
 * 将内部表达式转换为 Jira 风格的存筛条件。
 */
export function toStoredRelativeDateCondition(value) {
    const parsed = parseRelativeDateExpression(value)
    if (!parsed) {
        return null
    }
    return {
        opt: Opt.LT,
        val: parsed.duration
    }
}

/**
 * 将 Jira 风格的存筛条件规范化为日期控件的内部表达式。
 */
export function fromStoredRelativeDateCondition(opt, value) {
    if (opt !== Opt.LT && opt !== Opt.LE) {
        return null
    }
    const parsed = parseRelativeDateDuration(value)
    if (!parsed) {
        return null
    }
    return {
        opt: Opt.BTW,
        val: parsed.expression
    }
}

/**
 * 以给定时刻为终点，解析出相对时间对应的绝对起止时间。
 */
export function resolveRelativeDateExpression(value, now = new Date()) {
    const parsed = parseRelativeDateExpression(value)
    if (!parsed) {
        return null
    }
    const end = dayjs(now)
    const start = end.subtract(parsed.amount, DAYJS_UNITS[parsed.unit])
    return {
        start: start.toDate(),
        end: end.toDate()
    }
}
