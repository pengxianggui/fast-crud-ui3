import {describe, expect, it} from 'vitest'
import dayjs from 'dayjs'
import {
    fromStoredRelativeDateCondition,
    normalizeRelativeDateExpression,
    parseRelativeDateExpression,
    resolveRelativeDateExpression,
    toStoredRelativeDateCondition
} from '../../packages/util/relative-date.js'

const NOW = new Date('2026-12-12T12:00:00+08:00')

function expectRange(expression, start, end) {
    const range = resolveRelativeDateExpression(expression, NOW)
    expect(range).not.toBeNull()
    expect(dayjs(range.start).valueOf()).toBe(dayjs(start).valueOf())
    expect(dayjs(range.end).valueOf()).toBe(dayjs(end).valueOf())
}

describe('相对时间表达式', () => {
    it('支持空格并规范化为紧凑表达式', () => {
        expect(normalizeRelativeDateExpression(' < 2h ')).toBe('<2h')
        expect(normalizeRelativeDateExpression(' <= 2h ')).toBe('<2h')
        expect(parseRelativeDateExpression('<5m')).toMatchObject({amount: 5, unit: 'm'})
    })

    it('拒绝缺少 <、零值、未知单位和错误大小写', () => {
        expect(parseRelativeDateExpression('1h')).toBeNull()
        expect(parseRelativeDateExpression('<0h')).toBeNull()
        expect(parseRelativeDateExpression('<1H')).toBeNull()
        expect(parseRelativeDateExpression('<1d2h')).toBeNull()
        expect(parseRelativeDateExpression('<23')).toBeNull()
        expect(parseRelativeDateExpression('>23m')).toBeNull()
    })

    it('m 为分钟，M 为自然月', () => {
        expectRange('<5m', '2026-12-12T11:55:00+08:00', NOW)
        expectRange('<1M', '2026-11-12T12:00:00+08:00', NOW)
    })

    it('h/d/w 使用精确滚动时长', () => {
        expectRange('<2h', '2026-12-12T10:00:00+08:00', NOW)
        expectRange('<1d', '2026-12-11T12:00:00+08:00', NOW)
        expectRange('<1w', '2026-12-05T12:00:00+08:00', NOW)
    })

    it('y 使用自然年减法', () => {
        expectRange('<1y', '2025-12-12T12:00:00+08:00', NOW)
    })

    it('支持 Jira 风格存筛格式的双向转换', () => {
        expect(toStoredRelativeDateCondition('<2h')).toEqual({opt: '<', val: '2h'})
        expect(toStoredRelativeDateCondition('<=2h')).toEqual({opt: '<', val: '2h'})
        expect(fromStoredRelativeDateCondition('<', '2h')).toEqual({opt: 'between', val: '<2h'})
        expect(fromStoredRelativeDateCondition('<=', '2h')).toEqual({opt: 'between', val: '<2h'})
        expect(fromStoredRelativeDateCondition('between', ['2026-01-01', '2026-01-02'])).toBeNull()
    })
})
