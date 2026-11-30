import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'
import StoredFilter from '../../../packages/components/table/src/stored-filter.vue'
import StoredFilterManager from '../../../packages/components/table/src/stored-filter-manager.vue'
import FastTableOption from '../../../packages/model/fastTableOption.js'
import FilterComponentConfig from '../../../packages/model/filterComponentConfig.js'
import Opt from '../../../packages/model/opt.js'
import {getCustomFilterGroups, setCustomFilterGroups} from '../../../packages/components/table/src/util.js'
import {getFromLocalStorage} from '../../../packages/util/cache.js'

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

function createFilter(overrides = {}) {
    return new FilterComponentConfig({
        component: 'el-input',
        col: 'name',
        label: 'Name',
        opt: Opt.LIKE,
        val: 'Ada',
        type: 'quick',
        props: {clearable: true},
        ...overrides
    })
}

function createOption() {
    return new FastTableOption({
        id: 'stored-filter-save-as-test',
        baseUrl: '/test',
        style: {size: 'default'}
    })
}

beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage())
    vi.stubGlobal('sessionStorage', new MemoryStorage())
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('存筛另存为快照', () => {
    it('收集快筛、简筛和动筛的有效条件并深拷贝', () => {
        const quick = createFilter({col: 'quick', val: 'q'})
        const easy = createFilter({col: 'easy', val: 'e', type: 'easy'})
        const dynamic = createFilter({col: 'dynamic', val: 'd', type: 'dynamic'})
        const inactive = createFilter({col: 'inactive', val: ''})
        const disabled = createFilter({col: 'disabled', val: 'x'})
        disabled.disabled = true
        const vm = {
            quickFilters: [quick, inactive],
            easyFilters: [easy],
            dynamicFilters: [dynamic, disabled]
        }

        const result = Table.methods.getBaseActiveFilters.call(vm)

        expect(result.map(f => f.col)).toEqual(['quick', 'easy', 'dynamic'])
        expect(result[0]).not.toBe(quick)
        result[0].val = 'changed'
        expect(quick.val).toBe('q')
    })

    it('合并已选存筛条件及其 extra，同时过滤无效条件', () => {
        const base = createFilter({col: 'base', val: 'base'})
        const stored = createFilter({col: 'stored', val: 'saved', type: 'stored'})
        const inactive = createFilter({col: 'empty', val: ''})
        const vm = {
            groupLabels: ['Group A'],
            getBaseFilters: () => [base],
            getStoreFilters: () => [stored, inactive],
            getStoreExtra: () => ({keyword: 'current'})
        }
        vm.getActiveFiltersForSave = StoredFilter.methods.getActiveFiltersForSave

        const result = StoredFilter.methods.getActiveFiltersForSave.call(vm)

        expect(result.map(f => f.col)).toEqual(['base', 'stored'])
        expect(StoredFilter.computed.hasActiveFiltersForSave.call(vm)).toBe(true)
    })

    it('没有有效条件和存筛 extra 时禁用另存为', () => {
        const vm = {
            groupLabels: [],
            getBaseFilters: () => [createFilter({col: 'empty', val: ''})],
            getStoreFilters: () => [],
            getStoreExtra: () => ({})
        }
        vm.getActiveFiltersForSave = StoredFilter.methods.getActiveFiltersForSave

        expect(StoredFilter.computed.hasActiveFiltersForSave.call(vm)).toBe(false)
    })
})

describe('存筛另存为编辑器', () => {
    it('保留旧组合但只展示预填的新组合', () => {
        const existing = {
            label: 'Existing',
            filters: [createFilter()],
            extra: {},
            buildIn: false,
            compatible: true
        }
        const preset = {
            label: '',
            filters: [createFilter({col: 'age', val: 18})],
            extra: {keyword: 'auto'},
            buildIn: false,
            compatible: true
        }
        const data = StoredFilterManager.data.call({
            storeGroups: [existing],
            presetGroup: preset
        })
        const visibleGroups = StoredFilterManager.computed.visibleGroups.call({
            ...data,
            saveAsMode: true
        })

        expect(data.groups).toHaveLength(2)
        expect(visibleGroups).toHaveLength(1)
        expect(visibleGroups[0]).toMatchObject({
            label: '',
            buildIn: false,
            saveAsPreset: true
        })
        expect(visibleGroups[0].filters[0].col).toBe('age')
        expect(existing.filters).toHaveLength(1)
    })

    it('持久化 extra 且保存多个组合时不覆盖已有项', () => {
        const option = createOption()
        const existingFilter = createFilter({col: 'name', val: 'old'})
        const newFilter = createFilter({col: 'age', val: 18, opt: Opt.EQ})
        const groups = [
            {
                label: 'Existing',
                filters: [existingFilter],
                extra: {tenant: 'A'},
                buildIn: false
            },
            {
                label: 'New',
                filters: [newFilter],
                extra: {keyword: 'auto'},
                buildIn: false
            }
        ]

        setCustomFilterGroups(option, groups)

        const stored = getFromLocalStorage(`STORED_CONDS:${option.id}`)
        expect(stored).toHaveLength(2)
        expect(stored.map(g => g.label)).toEqual(['Existing', 'New'])
        expect(stored[1].extra).toEqual({keyword: 'auto'})
    })

    it('兼容没有 extra 的旧存筛数据', () => {
        const option = createOption()
        setCustomFilterGroups(option, [{
            label: 'Legacy',
            filters: [createFilter({col: 'name', val: 'legacy'})],
            buildIn: false
        }])
        const columnConfig = {
            name: {
                tableColumnComponentName: 'FastTableColumnInput',
                customConfig: {
                    col: 'name',
                    label: 'Name',
                    props: {}
                }
            }
        }

        const groups = getCustomFilterGroups(option, columnConfig)

        expect(groups).toHaveLength(1)
        expect(groups[0].extra).toEqual({})
        expect(groups[0].filters[0]).toMatchObject({
            col: 'name',
            opt: Opt.LIKE,
            val: 'legacy'
        })
    })
})
