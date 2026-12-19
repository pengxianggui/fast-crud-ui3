import {describe, expect, it, vi} from 'vitest'
import '../../../packages/components/table/index.js'
import Table from '../../../packages/components/table/src/table.vue'

describe('FastTable batchUpdatable', () => {
    it('关闭批量编辑时不会触发行编辑', () => {
        const beforeToUpdate = vi.fn()
        const addToEditRows = vi.fn()
        const table = {
            updatable: true,
            batchUpdatable: false,
            status: 'normal',
            option: {context: {}, beforeToUpdate},
            addToEditRows,
            list: []
        }

        Table.methods.activeBatchEdit.call(table)

        expect(beforeToUpdate).not.toHaveBeenCalled()
        expect(addToEditRows).not.toHaveBeenCalled()
    })
})
