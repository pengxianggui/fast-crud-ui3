import {describe, expect, it} from 'vitest'
import FastTableOption from '../../packages/model/fastTableOption.js'

describe('FastTableOption', () => {
    it('beforeLoad 支持 async 函数', () => {
        expect(() => new FastTableOption({
            context: {},
            baseUrl: 'test',
            beforeLoad: async () => {
            }
        })).not.toThrow()
    })
})
