<template>
  <div class="fc-easy-filter">
    <template v-if="activeFilter">
      <fast-select ref="columnSelect" class="fc-easy-filter-column" :options="filters" v-model="activeFilterCol" label-key="label"
                   val-key="col"
                   :size="size"
                   :style="columnWidthStyle"
                   :filterable="true"
                   :fit-input-width="false"
                   @change="changeField"/>
      <span ref="labelMeasure" class="fc-easy-filter-column-measure" aria-hidden="true">{{ activeFilter.label }}</span>
      <component ref="easyFilterComp" class="fc-easy-filter-value" :is="activeFilter.component"
                 v-model="activeFilter.val"
                 v-bind="activeFilter.props"
                 :size="size"
                 @clear="handleClear"
                 @keydown.enter="handleEnter"/>
    </template>
  </div>
</template>

<script>
import {nextTick} from "vue";
import FastSelect from "../../select/src/fast-select.vue";
import {RefreshLeft, Search} from "@element-plus/icons-vue";
import {isEmpty, isFunction, isKeydownComposing, isUndefined} from "../../../util/util.js";

export default {
  name: "easy-filter",
  components: {FastSelect},
  emits: ['search'],
  props: {
    filters: {
      type: Array,
      default: () => []
    },
    size: {
      type: String,
      default: () => 'small'
    },
    columnMinWidth: {
      type: Number,
      default: 60
    },
    columnMaxWidth: {
      type: Number,
      default: 220
    }
  },
  computed: {
    RefreshLeft() {
      return RefreshLeft
    },
    Search() {
      return Search
    },
    activeFilter() {
      if (this.filters.length === 0 || isEmpty(this.activeFilterCol)) {
        return null
      }
      const activeFilter = this.filters.find(filter => filter.col === this.activeFilterCol)
      activeFilter.disabled = false // 启用此列
      return activeFilter
    },
    columnWidthStyle() {
      const {min, max} = this.getColumnWidthBounds()
      const width = Math.min(Math.max(this.columnWidth, min), max)
      return {
        width: `${width}px`,
        minWidth: `${min}px`,
        maxWidth: `${max}px`
      }
    }
  },
  data() {
    return {
      activeFilterCol: null,
      columnWidth: this.columnMinWidth
    }
  },
  created() {
    this.initActiveFilterCol()
  },
  mounted() {
    this.scheduleColumnWidthUpdate()
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => this.scheduleColumnWidthUpdate())
    }
    this.$nextTick(() => {
      if (this.$refs.easyFilterComp && isFunction(this.$refs.easyFilterComp.focus)) {
        setTimeout(() => {
          this.$refs.easyFilterComp.focus()
        }, 50) // 如果当前FastTable在ElDialog中,会因为visible之后的动画二导致渲染会稍晚一点, 只nextTick不够，这里稍等会会
      }
    })
  },
  watch: {
    'filters.length': function () {
      this.initActiveFilterCol()
      this.scheduleColumnWidthUpdate()
    },
    filters: {
      deep: true,
      handler() {
        this.scheduleColumnWidthUpdate()
      }
    },
    'activeFilter.label'() {
      this.scheduleColumnWidthUpdate()
    },
    size() {
      this.scheduleColumnWidthUpdate()
    },
    columnMinWidth() {
      this.scheduleColumnWidthUpdate()
    },
    columnMaxWidth() {
      this.scheduleColumnWidthUpdate()
    }
  },
  methods: {
    initActiveFilterCol() {
      if (!isEmpty(this.filters)) {
        const activeFilter = this.filters.find(f => f.disabled === false)
        this.activeFilterCol = isUndefined(activeFilter) ? this.filters[0].col : activeFilter.col
      }
    },
    changeField() {
      this.filters.map(filter => {
        filter.disabled = (filter.col !== this.activeFilterCol) // 保证只有activeFilter生效， 这样就不用清理切换之前的控件值了，使用体验更好
      })
    },
    getColumnWidthBounds() {
      const min = Math.max(1, Number(this.columnMinWidth) || 60)
      const max = Math.max(min, Number(this.columnMaxWidth) || 220)
      return {min, max}
    },
    calculateColumnWidth({labelWidth, paddingLeft, paddingRight, prefixWidth, suffixWidth, gap}) {
      const {min, max} = this.getColumnWidthBounds()
      const width = labelWidth + paddingLeft + paddingRight + prefixWidth + suffixWidth + gap
      return Math.min(Math.max(Math.ceil(width), min), max)
    },
    scheduleColumnWidthUpdate() {
      this.$nextTick(() => this.updateColumnWidth())
    },
    updateColumnWidth() {
      const measureEl = this.$refs.labelMeasure
      const selectEl = this.$refs.columnSelect?.$el
      if (!measureEl || !selectEl) {
        return
      }
      const wrapper = selectEl.querySelector('.el-select__wrapper') || selectEl
      const selectedItem = wrapper.querySelector('.el-select__selected-item') || wrapper
      const selectedStyle = getComputedStyle(selectedItem)
      measureEl.style.fontFamily = selectedStyle.fontFamily
      measureEl.style.fontSize = selectedStyle.fontSize
      measureEl.style.fontWeight = selectedStyle.fontWeight
      measureEl.style.letterSpacing = selectedStyle.letterSpacing

      const wrapperStyle = getComputedStyle(wrapper)
      const prefixEl = wrapper.querySelector('.el-select__prefix')
      const suffixEl = wrapper.querySelector('.el-select__suffix')
      const prefixWidth = prefixEl?.getBoundingClientRect().width || 0
      const suffixWidth = suffixEl?.getBoundingClientRect().width || 0
      const gap = parseFloat(wrapperStyle.columnGap || wrapperStyle.gap) || 0
      this.columnWidth = this.calculateColumnWidth({
        labelWidth: measureEl.getBoundingClientRect().width,
        paddingLeft: parseFloat(wrapperStyle.paddingLeft) || 0,
        paddingRight: parseFloat(wrapperStyle.paddingRight) || 0,
        prefixWidth,
        suffixWidth,
        gap
      })
    },
    handleClear() {
      nextTick(() => {
        this.$emit('search')
      })
    },
    handleEnter(event) {
      // 输入法组合输入中按回车(如确认中文候选词)不触发搜索
      if (isKeydownComposing(event)) {
        return
      }
      nextTick(() => {
        this.$emit('search')
      })
    }
  }
}
</script>

<style scoped lang="scss">
.fc-easy-filter {
  display: flex;
  position: relative;

  .fc-easy-filter-column-measure {
    position: absolute;
    left: -9999px;
    top: 0;
    visibility: hidden;
    pointer-events: none;
    white-space: nowrap;
    font-family: inherit;
    font-size: 14px;
    line-height: 1;
  }

  .fc-easy-filter-column {
    width: 60px;
    min-width: 60px;
    max-width: 220px;
    flex: none;

    :deep(.el-select__wrapper),
    :deep(.el-input__wrapper) {
      box-shadow: inset 0 1px 0 0 #DCDFE6, inset 0 -1px 0 0 #DCDFE6, inset 1px 0 0 0 #DCDFE6; // 阴影模拟边框, 无"右边框"
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }
  }

  .fc-easy-filter-value {
    width: 280px;
    box-sizing: border-box;

    // 日期区间控件跟随筛选容器宽度，避免 Element Plus 默认 350px 宽度溢出并遮挡后面的按钮
    :deep(.el-date-editor) {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }
  }

  .fc-easy-filter-value :deep(.el-input__wrapper),
  :deep(.fc-easy-filter-value.el-input__wrapper),
  :deep(.fc-easy-filter-value .el-select__wrapper) {
    border-top-left-radius: 0 !important;
    border-bottom-left-radius: 0 !important;
  }
}
</style>
