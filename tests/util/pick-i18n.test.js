import {afterEach, describe, expect, it, vi} from 'vitest'
import {pick} from '../../packages/util/pick.js'
import FastTableOption from '../../packages/model/fastTableOption.js'
import {setLanguage} from '../../packages/i18n/index.js'

const {openDialog} = vi.hoisted(() => ({
    openDialog: vi.fn(() => Promise.resolve())
}))

vi.mock('../../packages/util/dialog.js', () => ({
    openDialog
}))

afterEach(() => {
    openDialog.mockClear()
    setLanguage('zh-CN')
})

describe('pick 默认按钮国际化', () => {
    it('跟随当前语言生成确定和取消按钮', () => {
        setLanguage('en')
        const option = new FastTableOption({
            id: 'pick-i18n-test',
            baseUrl: '/test'
        })

        pick({
            option,
            context: {}
        })

        const buttons = openDialog.mock.calls[0][0].dialogProps.buttons
        expect(buttons.map(button => button.text)).toEqual(['Confirm', 'Cancel'])
    })
})
