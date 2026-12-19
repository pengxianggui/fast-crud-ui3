import {describe, expect, it} from 'vitest'
import Opt from '../../../packages/model/opt.js'
import {buildFinalQueryComponentConfig} from '../../../packages/components/mapping.js'
import TableColumnConfig from '../../../packages/components/table-column/config.js'
import TableColumnInputConfig from '../../../packages/components/table-column-input/config.js'
import TableColumnTextareaConfig from '../../../packages/components/table-column-textarea/config.js'

const components = [
    ['FastTableColumn', TableColumnConfig],
    ['FastTableColumnInput', TableColumnInputConfig],
    ['FastTableColumnTextarea', TableColumnTextareaConfig]
]

function getCondMapFn(componentConfig) {
    const queryConfig = componentConfig.query({col: 'name', label: 'Name', props: {}}, 'dynamic')
    return queryConfig.condMapFn
}

function mapCond(componentConfig, opt, val) {
    const condMapFn = getCondMapFn(componentConfig)
    return condMapFn({col: 'name', opt, val})[0]
}

describe.each(components)('%s 输入值含英文逗号转 IN', (_name, componentConfig) => {
    it('默认 LIKE 输入 1,2,3 转为 IN', () => {
        expect(mapCond(componentConfig, Opt.LIKE, '1,2,3')).toMatchObject({
            col: 'name',
            opt: Opt.IN,
            val: ['1', '2', '3']
        })
    })

    it('= 前缀输入 1,2 转为 IN, 并去除首尾空白', () => {
        expect(mapCond(componentConfig, Opt.LIKE, '= 1 , 2 ')).toMatchObject({
            opt: Opt.IN,
            val: ['1', '2']
        })
    })

    it('!= 前缀保持 NE 字面值', () => {
        expect(mapCond(componentConfig, Opt.LIKE, '!=1,2')).toMatchObject({
            opt: Opt.NE,
            val: '1,2'
        })
    })

    it('无逗号或仅一个有效片段时保持原比较符', () => {
        expect(mapCond(componentConfig, Opt.LIKE, 'abc')).toMatchObject({opt: Opt.LIKE, val: 'abc'})
        expect(mapCond(componentConfig, Opt.LIKE, '1,')).toMatchObject({opt: Opt.LIKE, val: '1,'})
    })
})

describe('完整配置链路', () => {
    it('buildFinalQueryComponentConfig + getConds 同样转为 IN', () => {
        const filter = buildFinalQueryComponentConfig({col: 'name', label: '姓名', props: {}}, 'FastTableColumnInput', 'quick', {})
        filter.val = '大乔,小乔'
        expect(filter.getConds()).toEqual([
            expect.objectContaining({col: 'name', opt: Opt.IN, val: ['大乔', '小乔']})
        ])
    })
})
