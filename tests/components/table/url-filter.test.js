import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'
import {
    parseFiltersFromQuery,
    parseSearchToQuery
} from '../../../packages/components/table/src/url-filter.js'
import FastTableOption from '../../../packages/model/fastTableOption.js'
import Opt from '../../../packages/model/opt.js'

function createOption(options = {}) {
    return new FastTableOption({
        id: 'url-filter-test',
        baseUrl: '/test',
        style: {size: 'default'},
        ...options
    })
}

function createColumnConfig() {
    return {
        type: {
            tableColumnComponentName: 'FastTableColumnSelect',
            customConfig: {
                col: 'type',
                label: 'Type',
                filter: true,
                dynamicFilter: true,
                props: {
                    multiple: false,
                    options: [{label: 'A', value: 1}, {label: 'B', value: 2}]
                }
            }
        },
        tags: {
            tableColumnComponentName: 'FastTableColumnSelect',
            customConfig: {
                col: 'tags',
                label: 'Tags',
                filter: true,
                dynamicFilter: true,
                props: {
                    options: [{label: 'A', value: 1}, {label: 'B', value: 2}]
                }
            }
        },
        age: {
            tableColumnComponentName: 'FastTableColumnNumber',
            customConfig: {
                col: 'age',
                label: 'Age',
                filter: true,
                dynamicFilter: true,
                props: {}
            }
        },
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
        note: {
            tableColumnComponentName: 'FastTableColumnInput',
            customConfig: {
                col: 'note',
                label: 'Note',
                filter: true,
                dynamicFilter: true,
                props: {}
            }
        },
        createTime: {
            tableColumnComponentName: 'FastTableColumnDatePicker',
            customConfig: {
                col: 'createTime',
                label: 'Create Time',
                filter: true,
                dynamicFilter: true,
                props: {type: 'date', valueFormat: 'YYYY-MM-DD'}
            }
        },
        filterDisabled: {
            tableColumnComponentName: 'FastTableColumnInput',
            customConfig: {
                col: 'filterDisabled',
                label: 'Filter Disabled',
                filter: false,
                dynamicFilter: true,
                props: {}
            }
        },
        dynamicDisabled: {
            tableColumnComponentName: 'FastTableColumnInput',
            customConfig: {
                col: 'dynamicDisabled',
                label: 'Dynamic Disabled',
                filter: true,
                dynamicFilter: false,
                props: {}
            }
        }
    }
}

async function parse(query, columnConfig = createColumnConfig()) {
    return parseFiltersFromQuery(query, createOption(), columnConfig)
}

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {
    })
})

afterEach(() => {
    vi.restoreAllMocks()
})

describe('URL 动筛解析', () => {
    it('裸值默认等值，多选列内部转成单元素 in', async () => {
        const single = await parse({type: '1'})
        expect(single.filters).toHaveLength(1)
        expect(single.filters[0]).toMatchObject({col: 'type', opt: Opt.EQ, val: 1})

        const multiple = await parse({tags: '1'})
        expect(multiple.filters).toHaveLength(1)
        expect(multiple.filters[0]).toMatchObject({col: 'tags', opt: Opt.IN, val: [1]})
    })

    it('支持与 Opt 键名一致的点号比较符', async () => {
        const {filters} = await parse({
            'age.ge': '18',
            'age.lt': '50',
            'name.like': '张',
            'name.nlike': '李',
            'name.llike': '王',
            'name.rlike': '赵',
            'note.ne': 'x'
        })
        expect(filters.map(filter => [filter.col, filter.opt, filter.val])).toEqual([
            ['age', Opt.GE, 18],
            ['age', Opt.LT, 50],
            ['name', Opt.LIKE, '张'],
            ['name', Opt.NLIKE, '李'],
            ['name', Opt.LLIKE, '王'],
            ['name', Opt.RLIKE, '赵'],
            ['note', Opt.NE, 'x']
        ])
    })

    it('支持空值四件套', async () => {
        const {filters} = await parse({
            'name.null': '1',
            'note.nnull': '1',
            'type.empty': '1',
            'tags.nempty': '1'
        })
        expect(filters.map(filter => filter.opt)).toEqual([Opt.NULL, Opt.NNULL, Opt.EMPTY, Opt.NEMPTY])
        expect(filters.every(filter => filter.val === null)).toBe(true)
    })

    it('日期列裸值按单点处理，相对时间保持原字符串', async () => {
        const {filters} = await parse({
            createTime: '2026-01-01',
            'createTime.eq': '<1d'
        })
        expect(filters).toHaveLength(2)
        expect(filters[0]).toMatchObject({
            col: 'createTime',
            component: 'fast-table-date-filter',
            opt: Opt.BTW,
            val: ['2026-01-01', '2026-01-01']
        })
        expect(filters[1]).toMatchObject({col: 'createTime', opt: Opt.BTW, val: '<1d'})
    })

    it('日期列兼容存筛写法 lt/le + 时长', async () => {
        const {filters} = await parse({
            'createTime.lt': '1d',
            'createTime.le': '2h'
        })
        expect(filters).toHaveLength(2)
        expect(filters[0]).toMatchObject({col: 'createTime', opt: Opt.BTW, val: '<1d'})
        expect(filters[1]).toMatchObject({col: 'createTime', opt: Opt.BTW, val: '<2h'})
        expect(filters[0].getConds().map(cond => cond.opt)).toEqual([Opt.GE, Opt.LE])
    })

    it('字面值不会被当成空值条件', async () => {
        const {filters} = await parse({name: 'null'})
        expect(filters[0]).toMatchObject({col: 'name', opt: Opt.EQ, val: 'null'})
    })

    it('等值字面值命中输入语法时使用 = 前缀转义', async () => {
        const {filters} = await parse({'name.eq': '~abc', 'note.eq': 'x*'})
        expect(filters).toHaveLength(2)
        expect(filters[0].getConds()).toEqual([expect.objectContaining({col: 'name', opt: Opt.EQ, val: '~abc'})])
        expect(filters[1].getConds()).toEqual([expect.objectContaining({col: 'note', opt: Opt.EQ, val: 'x*'})])
    })

    it('输入列值含英文逗号时转为 IN', async () => {
        const {filters} = await parse({name: '1,2'})
        expect(filters).toHaveLength(1)
        expect(filters[0]).toMatchObject({col: 'name', opt: Opt.IN, val: ['1', '2']})
        expect(filters[0].getConds()).toEqual([expect.objectContaining({col: 'name', opt: Opt.IN, val: ['1', '2']})])
    })

    it('输入列非等值比较符不触发逗号转 IN', async () => {
        const {filters} = await parse({'note.ne': '1,2'})
        expect(filters).toHaveLength(1)
        expect(filters[0]).toMatchObject({col: 'note', opt: Opt.NE, val: '1,2'})
    })

    it('忽略不支持的多值、越界比较符和非法值', async () => {
        const {filters} = await parse({
            'tags.in': '1,2',
            'createTime.btw': '2026-01-01,2026-01-31',
            'type.ne': '1',
            'createTime.ge': '2026-01-01',
            age: 'abc',
            unknown: '1',
            filterDisabled: '1',
            dynamicDisabled: '1'
        })
        expect(filters).toHaveLength(0)
    })
})

describe('原生地址栏参数', () => {
    it('解析 search, 重复 key 转为数组', () => {
        expect(parseSearchToQuery('?name=%E5%A4%A7%E4%B9%94&age=18&age=20')).toEqual({
            name: '大乔',
            age: ['18', '20']
        })
        expect(parseSearchToQuery('')).toEqual({})
    })
})

describe('表格实例地址栏透传', () => {
    function createRouter(initialQuery = {}) {
        const route = {path: '/order', query: {...initialQuery}}
        const currentRoute = {value: {...route, hash: '#detail'}}
        return {currentRoute, replace: vi.fn(next => { currentRoute.value = next })}
    }

    function createVm(option, state = {}) {
        return {
            option,
            columnConfig: state.columnConfig || createColumnConfig(),
            dynamicFilters: state.dynamicFilters || [],
            $router: state.$router,
            isUrlFilterEnabled: Table.methods.isUrlFilterEnabled,
            resolveUrlQueryReader: Table.methods.resolveUrlQueryReader,
            applyDynamicFiltersFromUrl: Table.methods.applyDynamicFiltersFromUrl
        }
    }

    it('默认开启，清理已应用参数后重新挂载不会恢复已删除条件', async () => {
        const router = createRouter({foo: 'bar', name: '1,2,3'})
        const vm = createVm(createOption(), {$router: router})
        expect(await vm.applyDynamicFiltersFromUrl()).toBe(1)
        expect(vm.dynamicFilters[0]).toMatchObject({col: 'name', opt: Opt.IN})
        expect(router.replace).toHaveBeenCalledWith({path: '/order', query: {foo: 'bar'}, hash: '#detail'})
        vm.dynamicFilters.splice(0)
        const next = createVm(createOption(), {$router: router})
        expect(await next.applyDynamicFiltersFromUrl()).toBe(0)
        expect(next.dynamicFilters).toEqual([])
        expect(router.replace).toHaveBeenCalledTimes(1)
    })

    it('只移除同名参数中解析成功的值', async () => {
        const router = createRouter({age: ['18', 'bad', '18'], tab: 'pending'})
        const vm = createVm(createOption({urlFilter: true}), {$router: router})
        expect(await vm.applyDynamicFiltersFromUrl()).toBe(2)
        expect(router.currentRoute.value.query).toEqual({age: ['bad'], tab: 'pending'})
    })

    it('并发挂载的表格合并清理各自识别的参数', async () => {
        const router = createRouter({type: '1', age: '18', tab: 'pending'})
        const {type, age} = createColumnConfig()
        const tasks = [{type}, {age}].map(columnConfig =>
            createVm(createOption(), {$router: router, columnConfig}).applyDynamicFiltersFromUrl())
        expect(await Promise.all(tasks)).toEqual([1, 1])
        expect(router.replace).toHaveBeenCalledTimes(1)
        expect(router.currentRoute.value.query).toEqual({tab: 'pending'})
    })

    it('解析期间切换路由后不修改新地址', async () => {
        const router = createRouter({type: '1'})
        const task = createVm(createOption(), {$router: router}).applyDynamicFiltersFromUrl()
        router.currentRoute.value = {path: '/other', query: {}}
        await task
        expect(router.replace).not.toHaveBeenCalled()
    })

    it('路由清理失败仍保留动筛和有效条数', async () => {
        const router = createRouter({type: '1'})
        router.replace.mockRejectedValue(new Error('blocked'))
        const vm = createVm(createOption(), {$router: router})
        expect(await vm.applyDynamicFiltersFromUrl()).toBe(1)
        expect(vm.dynamicFilters[0]).toMatchObject({col: 'type', opt: Opt.EQ, val: 1})
        expect(console.warn).toHaveBeenCalled()
    })

    it('原生地址栏保留历史状态、编码和 hash', async () => {
        const history = {state: {key: 1}, replaceState: vi.fn()}
        const location = new URL('https://example.org/order?age=18&tab=a%20b&age=bad#detail')
        vi.stubGlobal('window', {location, history})
        try {
            const vm = createVm(createOption())
            expect(await vm.applyDynamicFiltersFromUrl()).toBe(1)
            expect(history.replaceState).toHaveBeenCalledWith(history.state, '',
                'https://example.org/order?tab=a%20b&age=bad#detail')
        } finally {
            vi.unstubAllGlobals()
        }
    })

    it('开关关闭时不读取地址栏', async () => {
        const router = createRouter({type: '1'})
        const option = createOption({urlFilter: false})
        const vm = createVm(option, {$router: router})
        expect(vm.isUrlFilterEnabled()).toBe(false)
        expect(await vm.applyDynamicFiltersFromUrl()).toBe(0)
        expect(vm.dynamicFilters).toEqual([])
        expect(router.replace).not.toHaveBeenCalled()
    })

    it('非法条件全部忽略且不抛异常', async () => {
        const router = createRouter({
            unknown: '1',
            filterDisabled: '1',
            dynamicDisabled: '1',
            'age.foo': '1',
            'tags.in': '1,2',
            'age.ge': 'abc'
        })
        const option = createOption({urlFilter: true})
        const vm = createVm(option, {$router: router})
        await expect(vm.applyDynamicFiltersFromUrl()).resolves.toBe(0)
        expect(vm.dynamicFilters).toEqual([])
        expect(router.replace).not.toHaveBeenCalled()
    })
})
