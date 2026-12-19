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

    it('batchUpdatable 默认为 true', () => {
        const option = new FastTableOption({context: {}, baseUrl: 'test'})
        expect(option.batchUpdatable).toBe(true)
    })

    it('batchUpdatable 支持关闭', () => {
        const option = new FastTableOption({context: {}, baseUrl: 'test', batchUpdatable: false})
        expect(option.batchUpdatable).toBe(false)
    })

    it('batchUpdatable 必须为布尔值或函数', () => {
        expect(() => new FastTableOption({context: {}, baseUrl: 'test', batchUpdatable: 'no'})).toThrow('batchUpdatable必须为布尔值或返回布尔值的函数')
    })
})
