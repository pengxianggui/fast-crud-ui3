// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest'
import {ElMessage} from 'element-plus'
import '../../packages/index.js'
import {setLanguage, t} from '../../packages/i18n/index.js'
import TableColumnSwitch from '../../packages/components/table-column-switch/src/table-column-switch.vue'
import StoredFilterManager from '../../packages/components/table/src/stored-filter-manager.vue'
import FastTableOption from '../../packages/model/fastTableOption.js'

afterEach(() => {
    document.body.innerHTML = ''
    setLanguage('zh-CN')
    vi.restoreAllMocks()
})

describe('用户可见固定文案国际化', () => {
    it('补齐索引列、全选和存筛校验的中英文词条', () => {
        setLanguage('en')
        expect(t('crud.table.index')).toBe('Index')
        expect(t('crud.table.selectAll')).toBe('Select All')
        expect(t('crud.filter.groupNameMaxLength', {max: 10, label: 'Group'})).toBe(
            'Group name cannot exceed 10 characters: Group'
        )
        expect(t('crud.filter.groupDescriptionPlaceholder')).toBe('Please enter a group description')
        expect(t('crud.filter.groupDescriptionMaxLength', {max: 100, label: 'Group'})).toBe(
            'Group description cannot exceed 100 characters: Group'
        )

        setLanguage('zh-CN')
        expect(t('crud.table.index')).toBe('序号')
        expect(t('crud.table.selectAll')).toBe('全选')
        expect(t('crud.filter.groupNameMaxLength', {max: 10, label: '组'})).toBe(
            '组合名长度不得超过10：组'
        )
        expect(t('crud.filter.groupDescriptionPlaceholder')).toBe('请输入组合描述')
        expect(t('crud.filter.groupDescriptionMaxLength', {max: 100, label: '组'})).toBe(
            '组合描述长度不得超过100：组'
        )
    })

    it('开关列未显式配置文案时使用当前语言的 yes/no', () => {
        const vm = {
            prop: 'enabled',
            config: {
                enabled: {
                    props: {
                        activeValue: true,
                        inactiveValue: false
                    }
                }
            }
        }
        const fatRow = {
            row: {enabled: true},
            editRow: {enabled: true},
            status: 'normal',
            config: vm.config
        }

        setLanguage('en')
        expect(TableColumnSwitch.methods.showLabel.call(vm, fatRow)).toBe('yes')

        setLanguage('zh-CN')
        expect(TableColumnSwitch.methods.showLabel.call(vm, fatRow)).toBe('是')
    })

    it('存筛保存校验提示使用当前语言', () => {
        setLanguage('en')
        vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
        const vm = {
            t,
            groups: [{label: '', filters: [], buildIn: false}],
            tableOption: new FastTableOption({
                id: 'i18n-stored-filter-test',
                baseUrl: '/test'
            }),
            $emit: vi.fn()
        }

        expect(() => StoredFilterManager.methods.saveStoreGroup.call(vm)).toThrow(
            'Please enter a group name'
        )
    })
})
