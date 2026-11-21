import {describe, expect, it} from 'vitest'
import {h} from 'vue'
// 先加载列注册入口, 再取 SFC: table.vue -> pick.js -> table/index.js 存在循环依赖,
// 反过来加载时 index.js 里的 FastTable 还是 undefined
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'

const FakeColumn = {
    name: 'FastTableColumn',
    props: {
        prop: {type: String},
        label: {type: String}
    }
}

// buildComponentConfig 只依赖实例上的这几个字段, 这里直接给一个假实例, 免去挂载完整表格(element-plus DOM)的成本
function createTableVm(vnodes) {
    return {
        $slots: {default: () => vnodes},
        option: {style: {size: 'default'}},
        quickFilters: [],
        easyFilters: [],
        columnConfig: {}
    }
}

describe('buildComponentConfig 保存 displaySlot', () => {
    it('把列上的展示插槽存入 columnConfig, 供删除确认弹窗复用', () => {
        const defaultSlot = () => ['img']
        const vm = createTableVm([h(FakeColumn, {prop: 'img', label: '主图'}, {default: defaultSlot})])

        Table.methods.buildComponentConfig.call(vm)

        expect(vm.columnConfig.img).toBeTruthy()
        expect(vm.columnConfig.img.displaySlot).toBe(defaultSlot)
    })

    it('没有自定义插槽的列 displaySlot 为空', () => {
        const vm = createTableVm([h(FakeColumn, {prop: 'name', label: '名称'})])

        Table.methods.buildComponentConfig.call(vm)

        expect(vm.columnConfig.name).toBeTruthy()
        expect(vm.columnConfig.name.displaySlot).toBeNull()
    })
})
