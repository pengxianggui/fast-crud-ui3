import {describe, expect, it, vi} from 'vitest'
import {h} from 'vue'
import {iterBuildComponentConfig, resolveDisplaySlot} from '../../../packages/components/table/src/util.js'

const FakeColumn = {
    name: 'FastTableColumn',
    props: {
        prop: {type: String},
        label: {type: String}
    }
}

function buildColumn(slots) {
    return h(FakeColumn, {prop: 'name', label: '名称'}, slots)
}

describe('resolveDisplaySlot', () => {
    it('default 优先于 normal', () => {
        const defaultSlot = () => ['default']
        const normalSlot = () => ['normal']
        const column = buildColumn({default: defaultSlot, normal: normalSlot})

        expect(resolveDisplaySlot(column)).toBe(defaultSlot)
    })

    it('只有 normal 时回退到 normal', () => {
        const normalSlot = () => ['normal']
        const column = buildColumn({normal: normalSlot})

        expect(resolveDisplaySlot(column)).toBe(normalSlot)
    })

    it('没有自定义插槽时返回 null', () => {
        expect(resolveDisplaySlot(buildColumn())).toBeNull()
    })

    it('子节点不是插槽对象时返回 null', () => {
        expect(resolveDisplaySlot(h(FakeColumn, {prop: 'name'}, '纯文本'))).toBeNull()
        expect(resolveDisplaySlot(h(FakeColumn, {prop: 'name'}, [h('span', '文本')]))).toBeNull()
        expect(resolveDisplaySlot(null)).toBeNull()
    })
})

describe('iterBuildComponentConfig 传递 displaySlot', () => {
    it('把列上的展示插槽随配置一起回调出去', () => {
        const defaultSlot = () => ['default']
        const callback = vi.fn()
        const tableOption = {style: {size: 'default'}}

        iterBuildComponentConfig([buildColumn({default: defaultSlot})], tableOption, callback)

        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback.mock.calls[0][0].displaySlot).toBe(defaultSlot)
    })

    it('操作列(无 prop)不进入配置, 也就不会带出插槽', () => {
        const callback = vi.fn()
        const tableOption = {style: {size: 'default'}}
        const operationColumn = h(FakeColumn, {}, {default: () => ['操作']})

        iterBuildComponentConfig([operationColumn], tableOption, callback)

        expect(callback).not.toHaveBeenCalled()
    })
})
