 import {describe, expect, it} from 'vitest'
import {Fragment, Text, h} from 'vue'
import {
    calculateOverflowStart,
    normalizeActionVNodes
} from '../../../packages/components/table/src/operation-overflow-actions.js'

describe('FastTable 插槽按钮自动收口', () => {
    it('按顺序保留能放下的前缀，其余进入更多', () => {
        expect(calculateOverflowStart({
            containerWidth: 340,
            fixedWidths: [100, 80],
            itemWidths: [70, 90, 50],
            gap: 8
        })).toBe(1)
    })

    it('为更多按钮预留宽度后重新计算', () => {
        expect(calculateOverflowStart({
            containerWidth: 330,
            fixedWidths: [100, 70],
            itemWidths: [80, 80],
            gap: 8
        })).toBe(1)
    })

    it('全部放得下时不移入更多', () => {
        expect(calculateOverflowStart({
            containerWidth: 360,
            fixedWidths: [100, 70],
            itemWidths: [80, 80],
            gap: 8
        })).toBe(2)
    })

    it('容器尚未展示时暂不计算', () => {
        expect(calculateOverflowStart({
            containerWidth: 0,
            fixedWidths: [],
            itemWidths: [80]
        })).toBeNull()
    })

    it('展开 Fragment 并忽略空白文本与注释', () => {
        const first = h('button', {key: 'first'}, '审批')
        const second = h('button', {key: 'second'}, '归档')
        const nodes = normalizeActionVNodes([
            h(Fragment, null, [first, h(Text, ' '), first.key === 'first' ? h(Fragment, null, [second]) : null])
        ])

        expect(nodes).toEqual([first, second])
    })
})
