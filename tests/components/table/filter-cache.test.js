import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'
import DynamicFilterForm from '../../../packages/components/table/src/dynamic-filter-form.vue'
import FastTableOption from '../../../packages/model/fastTableOption.js'
import FilterComponentConfig from '../../../packages/model/filterComponentConfig.js'
import Opt from '../../../packages/model/opt.js'
import PageQuery from '../../../packages/model/pageQuery.js'
import tableColumnMixin from '../../../packages/mixins/table-column.js'
import {getFromSessionStorage, setToSessionStorage} from '../../../packages/util/cache.js'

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

function createTableVm(option, state = {}) {
    const vm = {
        option,
        pageQuery: state.pageQuery || new PageQuery(1, 10),
        columnConfig: {
            name: {
                tableColumnComponentName: 'FastTableColumnInput',
                customConfig: {
                    col: 'name',
                    label: 'Name',
                    filter: true,
                    dynamicFilter: true,
                    props: {}
                }
            },
            status: {
                tableColumnComponentName: 'FastTableColumnInput',
                customConfig: {
                    col: 'status',
                    label: 'Status',
                    filter: true,
                    dynamicFilter: true,
                    props: {}
                }
            }
        },
        quickFilters: [],
        easyFilters: [],
        dynamicFilters: state.dynamicFilters || [],
        storedLabels: [],
        columnOrderState: state.columnOrderState || {},
        buildOrder: Table.methods.buildOrder
    }
    return vm
}

function createOption(options = {}) {
    return new FastTableOption({
        id: 'filter-cache-test',
        baseUrl: '/test',
        style: {size: 'default'},
        ...options
    })
}

beforeEach(() => {
    vi.stubGlobal('sessionStorage', new MemoryStorage())
    vi.stubGlobal('localStorage', new MemoryStorage())
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('动态筛选缓存', () => {
    it('首次加载一次，删除 URL 动筛并查询后重新挂载不再恢复', async () => {
        const currentRoute = {value: {path: '/order', query: {name: '1,2,3'}}}
        const router = {currentRoute, replace: vi.fn(next => { currentRoute.value = next })}
        async function mountTable() {
            const vm = createTableVm(createOption({style: {flexHeight: false}}))
            Object.assign(vm, {
                $router: router,
                enableFilterCache: true,
                buildComponentConfig: vi.fn(),
                pageLoad: vi.fn(() => Table.methods.stashFilter.call(vm)),
                ...Object.fromEntries(['isUrlFilterEnabled', 'resolveUrlQueryReader',
                    'applyDynamicFiltersFromUrl', 'popStashFilter'].map(key => [key, Table.methods[key]]))
            })
            await Table.mounted.call(vm)
            expect(vm.pageLoad).toHaveBeenCalledTimes(1)
            return vm
        }
        const first = await mountTable()
        expect(first.dynamicFilters[0].opt).toBe(Opt.IN)
        expect(currentRoute.value.query).toEqual({})
        const refreshed = await mountTable()
        expect(refreshed.dynamicFilters).toHaveLength(1)
        refreshed.dynamicFilters.splice(0)
        refreshed.pageLoad()
        expect((await mountTable()).dynamicFilters).toEqual([])
        expect(router.replace).toHaveBeenCalledTimes(1)
    })

    it('恢复 Distinct 勾选值、选项和 checkbox 组件', async () => {
        const option = createOption()
        const options = [
            {label: 'Active', value: 'A'},
            {label: 'Inactive', value: 'I'}
        ]
        const formVm = {
            localFilter: new FilterComponentConfig({
                component: 'el-input',
                col: 'status',
                label: 'Status',
                opt: Opt.LIKE,
                val: null,
                type: 'dynamic',
                props: {clearable: true}
            }),
            distinctCheckedValue: ['A'],
            distinctOptions: options,
            asc: '',
            $emit: vi.fn()
        }
        DynamicFilterForm.methods.ok.call(formVm)
        const {filter: distinctFilter} = formVm.$emit.mock.calls[0][1]

        expect(distinctFilter).toMatchObject({
            col: 'status',
            opt: Opt.IN,
            val: ['A'],
            type: 'dynamic'
        })
        const stashVm = createTableVm(option, {
            dynamicFilters: [distinctFilter],
            columnOrderState: {status: 'asc'}
        })

        Table.methods.stashFilter.call(stashVm)

        const popVm = createTableVm(option)
        await Table.methods.popStashFilter.call(popVm)

        expect(popVm.dynamicFilters).toHaveLength(1)
        const restored = popVm.dynamicFilters[0]
        expect(restored.component).toBe('fast-checkbox-group')
        expect(restored.opt).toBe(Opt.IN)
        expect(restored.val).toEqual(['A'])
        expect(restored.props.options).toEqual(options)
        expect(popVm.pageQuery.getOrder('status')).toMatchObject({col: 'status', asc: true})
        expect(popVm.columnOrderState.status).toBe('asc')
    })

    it('恢复空值与非空值条件，不降级为无效条件', async () => {
        const option = createOption()
        const emptyFilter = new FilterComponentConfig({
            component: 'el-input',
            col: 'name',
            label: 'Name',
            opt: Opt.EMPTY,
            val: null,
            type: 'dynamic',
            props: {clearable: true}
        })
        const notEmptyFilter = new FilterComponentConfig({
            component: 'el-input',
            col: 'name',
            label: 'Name',
            opt: Opt.NEMPTY,
            val: null,
            type: 'dynamic',
            props: {clearable: true}
        })
        const stashVm = createTableVm(option, {
            dynamicFilters: [emptyFilter, notEmptyFilter]
        })

        Table.methods.stashFilter.call(stashVm)

        const popVm = createTableVm(option)
        await Table.methods.popStashFilter.call(popVm)

        expect(popVm.dynamicFilters.map(f => f.opt)).toEqual([Opt.EMPTY, Opt.NEMPTY])
        expect(popVm.dynamicFilters.every(f => f.isEffective() && !f.disabled)).toBe(true)
        expect(popVm.dynamicFilters[0].condMsg).toContain('为空')
        expect(popVm.dynamicFilters[1].condMsg).toContain('不为空')
    })

    it('支持仅排序缓存，并在清除排序后移除旧缓存', () => {
        const option = createOption()
        const vm = createTableVm(option, {
            columnOrderState: {name: 'desc'}
        })

        Table.methods.stashFilter.call(vm)
        expect(getFromSessionStorage(`CACHE_FILTER:${option.id}`)).toContainEqual({
            type: 'order',
            orders: [{col: 'name', asc: false}]
        })

        delete vm.columnOrderState.name
        Table.methods.stashFilter.call(vm)
        expect(getFromSessionStorage(`CACHE_FILTER:${option.id}`)).toBeNull()
    })

    it('兼容缺少 options 的旧缓存和已移除列', async () => {
        const option = createOption()
        setToSessionStorage(`CACHE_FILTER:${option.id}`, [
            {type: 'dynamic', col: 'name', opt: Opt.LIKE, val: 'Ada', disabled: false},
            {type: 'dynamic', col: 'removed', opt: Opt.LIKE, val: 'old', disabled: false}
        ])
        const popVm = createTableVm(option)

        await Table.methods.popStashFilter.call(popVm)

        expect(popVm.dynamicFilters).toHaveLength(1)
        expect(popVm.dynamicFilters[0]).toMatchObject({
            col: 'name',
            component: 'el-input',
            opt: Opt.LIKE,
            val: 'Ada',
            disabled: false
        })
    })

    it('表头排序图标读取统一的列排序状态', () => {
        const headerColumn = tableColumnMixin.computed.headerColumn.call({
            prop: 'name',
            columnProp: {prop: 'name', label: 'Name', order: ''},
            columnOrderState: {name: 'desc'}
        })

        expect(headerColumn.order).toBe('desc')
    })
})

describe('Distinct Filter 能力开关', () => {
    it('关闭后不会发起 distinct 查询', () => {
        const list = vi.fn()
        DynamicFilterForm.methods.distinctLoad.call({
            distinctFilterable: false,
            option: {_list: list}
        })

        expect(list).not.toHaveBeenCalled()
    })

    it('支持布尔值和函数形式', () => {
        const vm = {
            option: {enableDistinctFilter: false},
            getBoolVal: Table.methods.getBoolVal,
            executeInContext: Table.methods.executeInContext,
            scopeParam: {}
        }

        expect(Table.computed.distinctFilterable.call(vm)).toBe(false)

        vm.option.enableDistinctFilter = () => true
        expect(Table.computed.distinctFilterable.call(vm)).toBe(true)
    })
})
