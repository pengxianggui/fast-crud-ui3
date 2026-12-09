// @vitest-environment jsdom
import {afterEach, describe, expect, it} from 'vitest'
import {createApp, defineComponent, h, isRef, nextTick, ref} from 'vue'
import ElementPlus, {ElConfigProvider, ElPagination, ElSelect} from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import FastCrudUI from '../../../packages/index.js'
import {openDialog} from '../../../packages/util/dialog.js'
import DynamicFilterForm from '../../../packages/components/table/src/dynamic-filter-form.vue'
import FastTableOption from '../../../packages/model/fastTableOption.js'
import FilterComponentConfig from '../../../packages/model/filterComponentConfig.js'

class ResizeObserverStub {
    observe() {}

    unobserve() {}

    disconnect() {}
}

globalThis.ResizeObserver = globalThis.ResizeObserver || ResizeObserverStub

const LocaleProbe = defineComponent({
    name: 'LocaleProbe',
    setup() {
        return () => h('div', {class: 'locale-probe'}, [
            h(ElSelect, {modelValue: ''}),
            h(ElPagination, {
                total: 1523,
                currentPage: 1,
                pageSize: 10,
                layout: 'total, sizes, prev, pager, next, jumper',
                'onUpdate:currentPage': () => {},
                'onUpdate:pageSize': () => {}
            })
        ])
    }
})

let mounted = []

function mountCard(locale, {passContext = true, component = LocaleProbe, props = {}} = {}) {
    const Child = defineComponent({
        name: 'DialogCaller',
        mounted() {
            openDialog({
                component,
                props,
                dialogProps: {title: 'probe'},
                ...(passContext ? {context: this} : {})
            }).catch(() => {
            })
        },
        render() {
            return h('div')
        }
    })
    const Root = defineComponent({
        name: 'Root',
        setup() {
            return () => h(ElConfigProvider, {locale: isRef(locale) ? locale.value : locale}, {
                default: () => h(Child)
            })
        }
    })
    const app = createApp(Root)
    app.use(ElementPlus, {locale: zhCn})
    app.use(FastCrudUI)
    const el = document.createElement('div')
    document.body.appendChild(el)
    app.mount(el)
    mounted.push({app, el})
    return {app, el}
}

async function settle() {
    for (let i = 0; i < 5; i++) {
        await nextTick()
    }
}

afterEach(() => {
    mounted.forEach(({app, el}) => {
        app.unmount()
        el.remove()
    })
    mounted = []
    document.body.innerHTML = ''
})

describe('openDialog 继承 ElConfigProvider 上下文', () => {
    it('弹窗内 el-select 与 el-pagination 使用 ElConfigProvider 的英文 locale', async () => {
        mountCard(en)
        await settle()

        const dialog = document.body.querySelector('.el-dialog')
        expect(dialog).not.toBeNull()
        const text = dialog.textContent
        expect(text).not.toContain('请选择')
        expect(text).not.toContain('共 1523 条')
        expect(text).not.toContain('条/页')
        expect(dialog.querySelector('.el-select__placeholder')?.textContent).toContain('Select')
        expect(text).toContain('Total 1523')
        expect(text).toContain('/page')
        expect(text).toContain('Go to')
    })

    it('弹窗打开后切换 ElConfigProvider 的 locale，弹窗内文案同步切换', async () => {
        const locale = ref(zhCn)
        mountCard(locale)
        await settle()

        expect(document.body.textContent).toContain('请选择')
        expect(document.body.textContent).toContain('共 1523 条')

        locale.value = en
        await settle()

        const text = document.body.textContent
        expect(text).not.toContain('请选择')
        expect(text).not.toContain('共 1523 条')
        expect(text).toContain('Select')
        expect(text).toContain('Total 1523')
    })

    it('动筛面板中的下拉筛选项使用英文占位符', async () => {
        const option = new FastTableOption({module: 'student'})
        const filter = new FilterComponentConfig({
            component: 'el-select',
            col: 'status',
            label: 'Status',
            props: {},
            type: 'dynamic'
        })
        mountCard(en, {
            component: DynamicFilterForm,
            props: {option, filter, order: '', query: option.pageQuery, distinctFilterable: false}
        })
        await settle()

        const dialog = document.body.querySelector('.el-dialog')
        expect(dialog).not.toBeNull()
        expect(dialog.textContent).not.toContain('请选择')
        expect(dialog.querySelector('.fc-dynamic-filter-component .el-select__placeholder')?.textContent).toContain('Select')
    })
})
