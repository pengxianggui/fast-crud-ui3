import {describe, expect, it, vi} from 'vitest'
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'
import RowForm from '../../../packages/components/table/src/row-form.vue'

const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0))

describe('FastTable 操作按钮防重复提交', () => {
    it('保存请求完成前忽略重复点击', async () => {
        let finishInsert
        const insertPromise = new Promise(resolve => {
            finishInsert = resolve
        })
        const fatRow = {
            row: {id: 1},
            editRow: {id: 1},
            config: {},
            status: 'insert'
        }
        const option = {
            context: {},
            _insertRows: vi.fn(() => insertPromise)
        }
        const vm = {
            editRows: [fatRow],
            savingEdits: false,
            status: 'insert',
            option,
            exitEditStatus: vi.fn(),
            pageLoad: vi.fn()
        }

        const firstSubmit = Table.methods.saveEditRows.call(vm)
        await flushPromises()

        expect(vm.savingEdits).toBe(true)
        Table.methods.saveEditRows.call(vm)
        await flushPromises()
        expect(option._insertRows).toHaveBeenCalledTimes(1)

        finishInsert()
        await firstSubmit

        expect(vm.savingEdits).toBe(false)
        expect(vm.exitEditStatus).toHaveBeenCalledTimes(1)
        expect(vm.pageLoad).toHaveBeenCalledTimes(1)
    })

    it('删除流程进行中时不再打开新的删除确认流程', () => {
        const beforeDeleteTip = vi.fn()
        const vm = {
            deletable: true,
            deleteFlowPending: true,
            option: {beforeDeleteTip}
        }

        Table.methods.deleteRow.call(vm)

        expect(beforeDeleteTip).not.toHaveBeenCalled()
    })

    it('弹窗表单保存时忽略重复点击', async () => {
        let finishInsert
        const insertPromise = new Promise(resolve => {
            finishInsert = resolve
        })
        const insertRows = vi.fn(() => insertPromise)
        const emit = vi.fn()
        const vm = {
            submitting: false,
            type: 'insert',
            row: {row: {}, editRow: {}, config: {}, status: 'insert'},
            option: {_insertRows: insertRows},
            $refs: {editForm: {validate: () => Promise.resolve()}},
            $emit: emit
        }

        RowForm.methods.submit.call(vm)
        RowForm.methods.submit.call(vm)
        await flushPromises()
        expect(insertRows).toHaveBeenCalledTimes(1)

        finishInsert()
        await flushPromises()

        expect(vm.submitting).toBe(false)
        expect(emit).toHaveBeenCalledWith('ok')
    })
})
