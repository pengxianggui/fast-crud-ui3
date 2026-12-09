import {h, defineComponent, reactive, createVNode, render} from 'vue'
import {ElDialog, ElButton} from 'element-plus'
import {getAppContext} from "../index.js"
import {isFunction} from "./util.js";

/**
 * 取出调用方组件实例的 provides 链。
 * Vue 的 provide 挂在组件实例上（如 ElConfigProvider 的 locale），
 * 而 openDialog 在 body 下另起渲染树，默认只能拿到 app 级 provide。
 * @param context 组件实例（this 或 getCurrentInstance() 的返回值）
 * @returns {Object|null}
 */
function resolveProvides(context) {
    if (!context) {
        return null
    }
    const instance = context.$ || context
    return instance && instance.provides ? instance.provides : null
}

/**
 * 弹窗根节点的 appContext：保留 app 级上下文，并把 provides 换成调用方的 provides 链，
 * 让 ElConfigProvider 提供的 locale、size、zIndex 等能被弹窗继承。
 * @param provides 调用方组件的 provides
 */
function buildDialogAppContext(provides) {
    const appContext = getAppContext()
    if (!provides) {
        return appContext
    }
    const base = appContext || {
        config: {},
        mixins: [],
        components: {},
        directives: {},
        provides: Object.create(null)
    }
    // 不修改全局 appContext，仅给当前弹窗挂一个副本
    return {...base, provides}
}

/**
 * 动态打开弹窗。
 * @param component 弹窗中的组件，可通过emit('ok', data)触发后续then, 或者 通过emit('cancel')取消弹窗触发catch
 * @param props 传递给component的props
 * @param dialogProps 传递给dialog的props, 其中还支持自定义的buttons数组，描述dialog按钮
 * @param context 调用方组件实例(通常传 this)，用于继承调用方所在组件树的 provide（如 ElConfigProvider 的 locale）
 * @example
 * openDialog({
 *  component: YourComponent,
 *  context: this,
 *  props: {
 *      model: {...}
 *  },
 *  dialogProps: {
 *      width: '50%',
 *      // dialog支持的props...
 *      ...
 *      // 自定义的配置
 *      okClose: true, // 弹出组件如果emit ok后是否关闭dialog, 默认关闭
 *      handleOk: (param) => {}, // ok事件处理的回调函数(作用同then, 但当okClose=true时, then只会执行一次, 单handleOk可以多次执行)
 *      handleCancel: (param) => {}, // cancel事件处理回调函数
 *      handleCancel: () => {},
 *      buttons: [
 *          {
 *              text: '确定',
 *              type: 'primary',
 *              onClick: (component) => { // component是你传入的YourComponent组件实例
 *                  if (!component.validate()) { // YourComponent里提供的校验方法
 *                      ElMessage.warning('校验不通过!')
 *                      return // 返回非Promise则不会关闭对话框
 *                  }
 *                  return Promise.resolve(component.getModel()) // YourComponent提供的getModel获取表单数据, 走resolve逻辑
 *              }
 *          },
 *          {
 *              text: '取消',
 *              onClick: (component) => {
 *                  return Promise.reject() // 走catch逻辑
 *              }
 *          }
 *          // 其它自定义按钮
 *      ]
 *  }
 * })
 * @returns {Promise<unknown>} 可以通过返回的Promise.then和catch分别处理ok事件(可获取component抛出的参数)和弹窗关闭事件
 */
export function openDialog({component, props = {}, dialogProps = {}, context = null}) {
    // 1.5.12 即使okClose设置为false, 第二次及之后触发ok事件并执行resolve后，外部仍然无法第二次走then逻辑, 因为promise已经成为终态了。
    // 解决方案是：同时支持传入回调函数: handleOk和handleCancel
    const {
        buttons = [],
        okClose = true,
        handleOk: _handleOk,
        handleCancel: _handleCancel,
        ...validDialogProps
    } = dialogProps

    return new Promise((resolve, reject) => {
        const container = document.createElement('div')
        document.body.appendChild(container)

        const state = reactive({visible: true})
        const buttonLoading = reactive({})
        let componentRef = null
        let _this = this

        const DialogWrapper = defineComponent({
            setup() {
                const handleCancel = (who) => {
                    state.visible = false
                    cleanup()
                    if (isFunction(_handleCancel)) {
                        _handleCancel.call(_this, who)
                    }
                    reject(who)
                }

                const handleOk = (data) => {
                    if (okClose === true) {
                        state.visible = false
                        cleanup()
                    }
                    if (isFunction(_handleOk)) {
                        _handleOk.call(_this, data)
                    }
                    resolve(data)
                }

                const cleanup = () => {
                    render(null, container) // 卸载 vnode
                    container.remove()      // 清理 DOM
                }

                return () => h(ElDialog, {
                    modelValue: state.visible,
                    'update:modelValue': (val) => {
                        state.visible = val
                        if (!val) cleanup()
                    },
                    onClose: () => handleCancel('dialog'),
                    ...validDialogProps
                }, {
                    default: () => {
                        return h(component, {
                            ref: (el) => (componentRef = el),
                            ...props,
                            onOk: (data) => handleOk(data),
                            onCancel: () => handleCancel('component')
                        })
                    },
                    footer: () => buttons.map((btn, index) =>
                        h(ElButton, {
                            type: btn.type,
                            icon: btn.icon,
                            size: btn.size,
                            loading: buttonLoading[index] === true,
                            disabled: buttonLoading[index] === true,
                            onClick: () => {
                                if (buttonLoading[index] === true) {
                                    return
                                }
                                const returnVal = btn.onClick?.(componentRef)
                                if (!(returnVal instanceof Promise)) return
                                buttonLoading[index] = true
                                return returnVal.then(handleOk).catch(() => handleCancel('dialog')).finally(() => {
                                    buttonLoading[index] = false
                                })
                            }
                        }, () => btn.text)
                    )
                })
            }
        })

        const vnode = createVNode(DialogWrapper)
        // 集成app上下文（全局组件），并继承调用方的provide链（ElConfigProvider的locale等）
        vnode.appContext = buildDialogAppContext(resolveProvides(context || this))
        render(vnode, container)
    })
}
