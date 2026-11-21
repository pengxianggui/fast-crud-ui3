<template>
  <fast-table class="fc-fast-table"
              :data="rows"
              :is-static="true"
              :option="tableOption"
              @selection-change="handleSelectionChange">
    <template v-for="column in columnProps">
      <component :is="column.componentName"
                 v-bind="column.props"
                 v-if="column.hidden === false">
        <!-- 复用列上定义的自定义展示插槽, 让图片/标签等单元格在确认弹窗里保持表格中的样子 -->
        <template #default="scope" v-if="column.displaySlot">
          <fast-slot-render :slot-fn="column.displaySlot" :scope="scope"/>
        </template>
      </component>
    </template>
    <template #button>
      <el-button type="danger" plain :disabled="checkedRows.length === 0" @click="handleRemove"
                 v-if="action === 'delete' && rows.length > 1">{{ t('crud.row.removeFromList') }}</el-button>
    </template>
  </fast-table>
</template>

<script>
import FastTableOption from "../../../model/fastTableOption.js"
import { useI18n } from '../../../i18n/index.js'

/**
 * 把表格列上的插槽函数渲染到当前组件树中。
 * 插槽函数由 withCtx 绑定了原表格的渲染上下文, 这里只负责提供一个调用入口,
 * 因此不需要也不应该重新实现列组件的展示逻辑。
 */
const FastSlotRender = {
  name: 'FastSlotRender',
  props: {
    slotFn: {
      type: Function,
      required: true
    },
    scope: {
      type: Object,
      default: () => ({})
    }
  },
  render() {
    return this.slotFn(this.scope)
  }
}

export default {
  name: 'RowConfirm',
  components: { FastSlotRender },
  setup() {
    const { t } = useI18n()
    return {
      t
    }
  },
  props: {
    rows: {
      type: Array,
      default: () => []
    },
    columnConfigs: Object,
    action: {
      type: String,
      default: () => 'view',
      validator: (value) => ['view', 'delete'].indexOf(value) > -1
    }
  },
  data() {
    return {
      tableOption: new FastTableOption({
        queryable: false,
        insertable: false,
        updatable: false,
        deletable: false,
        exportable: false,
        enableMulti: this.rows.length > 1
      }),
      checkedRows: []
    }
  },
  computed: {
    columnProps() {
      return this.columnConfigs.map(({tableColumnComponentName, customConfig, displaySlot}) => {
        const {hidden, showLength, col, label, props} = customConfig
        return {
          componentName: tableColumnComponentName,
          hidden: hidden,
          displaySlot: displaySlot,
          props: {
            ...props,
            filter: false,
            prop: col,
            label: label,
            showOverflowToolTip: true,
            showLength: showLength
          }
        }
      })
    }
  },
  methods: {
    handleSelectionChange({fatRows}) {
      this.checkedRows = fatRows
    },
    handleRemove() {
      for (let i = this.rows.length - 1; i >= 0; i--) {
        if (this.checkedRows.some(r => r === this.rows[i])) {
          this.rows.splice(i, 1)
        }
      }
    },
    getRows() {
      return this.rows
    }
  }
}
</script>

<style scoped lang="scss">
</style>
