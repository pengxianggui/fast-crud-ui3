import {
    Comment,
    Fragment,
    Teleport,
    Text,
    defineComponent,
    h,
    isVNode,
    nextTick,
    onBeforeUnmount,
    onMounted,
    onUpdated,
    ref,
    watch
} from 'vue'

/**
 * 将插槽输出展开为独立 action，Fragment 中的 v-for 子节点也会被拆开。
 * 空白文本和注释不参与布局与测量。
 */
export function normalizeActionVNodes(nodes, result = []) {
    if (!nodes) {
        return result
    }
    for (const node of nodes) {
        if (Array.isArray(node)) {
            normalizeActionVNodes(node, result)
            continue
        }
        if (!isVNode(node)) {
            continue
        }
        if (node.type === Fragment) {
            if (Array.isArray(node.children)) {
                normalizeActionVNodes(node.children, result)
            }
            continue
        }
        if (node.type === Comment) {
            continue
        }
        if (node.type === Text && !String(node.children).trim()) {
            continue
        }
        result.push(node)
    }
    return result
}

/**
 * 计算按顺序保留多少个 action。返回值之后的 action 进入“更多”。
 * 固定按钮始终计入，gap 为相邻可见项之间的间距。
 */
export function calculateOverflowStart({containerWidth, fixedWidths, itemWidths, gap = 0}) {
    if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
        return null
    }
    let usedWidth = 0
    let visibleCount = 0
    for (const width of fixedWidths) {
        usedWidth += width + (visibleCount > 0 ? gap : 0)
        visibleCount++
    }
    for (let index = 0; index < itemWidths.length; index++) {
        const nextWidth = usedWidth + itemWidths[index] + (visibleCount > 0 ? gap : 0)
        if (nextWidth > containerWidth + 0.5) {
            return index
        }
        usedWidth = nextWidth
        visibleCount++
    }
    return itemWidths.length
}

export default defineComponent({
    name: 'OperationOverflowActions',
    props: {
        overflowTarget: {
            type: Object,
            default: null
        },
        layoutKey: {
            type: String,
            default: ''
        }
    },
    emits: ['overflowChange'],
    setup(props, {slots, emit}) {
        const rootRef = ref(null)
        const overflowStart = ref(Infinity)
        const itemElements = []
        let actionCount = 0
        let reportedOverflow = false
        let resizeObserver = null
        let observedElements = []
        let scheduledFrame = null

        function reportOverflow(overflow) {
            if (overflow === reportedOverflow) {
                return
            }
            reportedOverflow = overflow
            emit('overflowChange', overflow)
        }

        function getParent() {
            return rootRef.value?.parentElement || null
        }

        function getAvailableWidth(parent) {
            const parentStyle = getComputedStyle(parent)
            const parentWidth = parent.clientWidth
                - (parseFloat(parentStyle.paddingLeft) || 0)
                - (parseFloat(parentStyle.paddingRight) || 0)
            const bar = parent.parentElement
            if (!bar?.classList.contains('fc-fast-table-operation-bar')) {
                return parentWidth
            }
            const barStyle = getComputedStyle(bar)
            const barWidth = bar.clientWidth
                - (parseFloat(barStyle.paddingLeft) || 0)
                - (parseFloat(barStyle.paddingRight) || 0)
            const filterElement = Array.from(bar.children).find(element => {
                return element.matches('.fc-operation-filter')
            })
            const filterWidth = filterElement?.getBoundingClientRect().width || 0
            const marginLeft = parseFloat(parentStyle.marginLeft) || 0
            return Math.max(0, barWidth - filterWidth - marginLeft)
        }

        function getElementWidth(element, parent) {
            if (!element) {
                return 0
            }
            const width = element.getBoundingClientRect().width
            if (width > 0) {
                return width
            }
            // 下拉菜单关闭时 popper 不可见，原节点宽度为 0。
            // 同步克隆一份仅用于测量，不会挂载组件，也不会触发事件或副作用。
            const clone = element.cloneNode(true)
            clone.style.position = 'absolute'
            clone.style.visibility = 'hidden'
            clone.style.pointerEvents = 'none'
            clone.style.width = 'max-content'
            parent.appendChild(clone)
            const cloneWidth = clone.getBoundingClientRect().width
            parent.removeChild(clone)
            return cloneWidth
        }

        function updateOverflow() {
            const root = rootRef.value
            const parent = getParent()
            if (!root || !parent || actionCount === 0) {
                overflowStart.value = Infinity
                reportOverflow(false)
                return
            }

            const parentStyle = getComputedStyle(parent)
            const parentWidth = getAvailableWidth(parent)
            if (parentWidth <= 0) {
                return
            }

            const fixedElements = Array.from(parent.children).filter(element => {
                return element !== root && (
                    element.matches('.fc-operation-fixed-action')
                    || element.matches('.fc-fast-table-operation-more')
                )
            })
            const fixedWidths = fixedElements
                .map(element => element.getBoundingClientRect().width)
                .filter(width => width > 0)
            const hasMoreButton = fixedElements.some(element => {
                return element.matches('.fc-fast-table-operation-more')
                    && element.getBoundingClientRect().width > 0
            })
            const itemWidths = itemElements
                .slice(0, actionCount)
                .map(element => getElementWidth(element, parent))
            const gap = parseFloat(parentStyle.columnGap || parentStyle.gap) || 0
            const start = calculateOverflowStart({
                containerWidth: parentWidth,
                fixedWidths,
                itemWidths,
                gap
            })
            if (start === null) {
                return
            }

            // 先让父级挂载“更多”及 Teleport 目标，再按“更多”按钮的实际宽度重新计算。
            if (start < actionCount && !hasMoreButton) {
                reportOverflow(true)
                return
            }

            overflowStart.value = start
            reportOverflow(start < actionCount)
        }

        function scheduleUpdate() {
            if (scheduledFrame !== null) {
                return
            }
            const raf = typeof requestAnimationFrame === 'function'
                ? requestAnimationFrame
                : callback => setTimeout(callback, 0)
            scheduledFrame = raf(() => {
                scheduledFrame = null
                updateOverflow()
            })
        }

        function observeLayout() {
            if (typeof ResizeObserver === 'undefined') {
                return
            }
            const parent = getParent()
            const bar = parent?.parentElement
            const filterElement = bar?.querySelector?.(':scope > .fc-operation-filter')
            const elements = [parent, bar, filterElement].filter(Boolean)
            if (elements.length === observedElements.length
                && elements.every((element, index) => element === observedElements[index])) {
                return
            }
            if (!resizeObserver) {
                resizeObserver = new ResizeObserver(scheduleUpdate)
            } else {
                resizeObserver.disconnect()
            }
            observedElements = elements
            elements.forEach(element => resizeObserver.observe(element))
        }

        onMounted(() => {
            observeLayout()
            scheduleUpdate()
        })

        onUpdated(() => {
            observeLayout()
            scheduleUpdate()
        })

        onBeforeUnmount(() => {
            resizeObserver?.disconnect()
            if (scheduledFrame !== null) {
                const caf = typeof cancelAnimationFrame === 'function'
                    ? cancelAnimationFrame
                    : clearTimeout
                caf(scheduledFrame)
            }
        })

        watch(() => props.layoutKey, scheduleUpdate)
        watch(() => props.overflowTarget, () => nextTick(scheduleUpdate))

        return () => {
            const defaultSlot = slots.default
            const actions = defaultSlot
                ? normalizeActionVNodes(defaultSlot())
                : []
            actionCount = actions.length
            itemElements.length = actionCount

            return h('div', {
                ref: rootRef,
                class: 'fc-operation-slot-actions'
            }, actions.map((vnode, index) => {
                const shouldOverflow = index >= overflowStart.value
                const target = props.overflowTarget
                const movedToOverflow = shouldOverflow && !!target
                const key = vnode.key === null || vnode.key === undefined
                    ? `operation-action-${index}`
                    : `operation-action-${String(vnode.key)}`
                return h(Teleport, {
                    key,
                    to: target || 'body',
                    disabled: !movedToOverflow
                }, [
                    h('span', {
                        class: [
                            'fc-operation-slot-action',
                            { 'is-overflow': movedToOverflow }
                        ],
                        ref: element => {
                            if (element) {
                                itemElements[index] = element
                            }
                        }
                    }, [vnode])
                ])
            }))
        }
    }
})
