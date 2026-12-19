// @vitest-environment jsdom
import {describe, expect, it} from 'vitest'
import '../../../packages/components/table/index.js'
import EasyFilter from '../../../packages/components/table/src/easy-filter.vue'

function getColumnWidth(values, bounds = {}) {
    const context = {
        columnMinWidth: bounds.min ?? 60,
        columnMaxWidth: bounds.max ?? 220
    }
    context.getColumnWidthBounds = EasyFilter.methods.getColumnWidthBounds.bind(context)
    return EasyFilter.methods.calculateColumnWidth.call(context, {
        paddingLeft: 12,
        paddingRight: 12,
        prefixWidth: 0,
        suffixWidth: 14,
        gap: 6,
        ...values
    })
}

describe('简筛字段名下拉宽度', () => {
    it('短字段名使用最小宽度', () => {
        expect(getColumnWidth({labelWidth: 5})).toBe(60)
    })

    it('按当前字段名宽度加上控件固定宽度计算', () => {
        expect(getColumnWidth({labelWidth: 75})).toBe(119)
    })

    it('超长字段名不超过最大宽度', () => {
        expect(getColumnWidth({labelWidth: 260})).toBe(220)
    })

    it('支持自定义最小和最大宽度', () => {
        expect(getColumnWidth({labelWidth: 20}, {min: 120, max: 180})).toBe(120)
        expect(getColumnWidth({labelWidth: 180}, {min: 120, max: 180})).toBe(180)
    })
})
