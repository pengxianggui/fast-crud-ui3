<template>
  <el-table-column class-name="fc-table-column"
                   :prop="prop"
                   :label="label"
                   :min-width="minWidth"
                   :show-overflow-tooltip="showOverflowTooltip"
                   v-bind="$attrs"
                   v-if="!hidden">
    <template #header="{column, $index}">
      <fast-table-head-cell :column="headerColumn" @click="headCellClick(column)">
        <slot name="header" v-bind:column="column" v-bind:$index="$index">
          <span>{{ label }}</span>
        </slot>
      </fast-table-head-cell>
    </template>

    <template #default="{row, column, $index}">
      <slot v-bind:row="row" v-bind:column="column" v-bind:$index="$index">
        <div v-if="!canEdit(row, column, $index)">
          <slot name="normal" v-bind:row="row" v-bind:column="column" v-bind:$index="$index">
            <fast-cell-content :value="showLabel(row)" :fat-row="row" :show-length="showLength" :linkTo="link"/>
          </slot>
        </div>
        <slot name="edit" v-bind:row="row" v-bind:column="column" v-bind:$index="$index" v-else>
          <fast-select v-model="row['editRow'][prop]"
                       v-bind="row['config'][prop]['props']"
                       :pick-object="row['editRow']"
                       :ref="prop + $index"
                       @change="(val) => handleChange(val, {row, column, $index})"
                       @blur="(event) => handleBlur(event, {row, column, $index})"
                       @focus="(event) => handleFocus(event, {row, column, $index})"
                       @clear="() => handleClear({row, column, $index})"
                       @visible-change="(visible) => $emit('visibleChange', visible, {row, column, $index})"
                       @remove-tag="(tagVal) => $emit('removeTag', tagVal, {row, column, $index})"></fast-select>
        </slot>
      </slot>
    </template>
  </el-table-column>
</template>

<script>
import tableColumn from "../../../mixins/table-column"
import FastSelect from "../../select/src/fast-select.vue"
import * as util from "../../../util/util.js"
import FastTableOption from '../../../model/fastTableOption.js'
import Query from '../../../model/query.js'
import Cond from '../../../model/cond.js'

export default {
  name: "FastTableColumnSelect",
  components: {FastSelect},
  mixins: [tableColumn],
  emits: ['visibleChange', 'removeTag'],
  props: {
    minWidth: {
      type: String,
      default: () => '90px'
    },
    quickFilterCheckbox: {
      type: Boolean,
      default: () => false,
      dispatch: true // 分发到底层组件里
    },
    options: {
      type: [Array, FastTableOption],
      default: () => [],
      dispatch: true // 分发到底层组件里
    },
    labelKey: {
      type: String,
      default: () => 'label',
      dispatch: true // 分发到底层组件里
    },
    valKey: {
      type: String,
      default: () => 'value',
      dispatch: true // 分发到底层组件里
    },
    // 级联场景下的选项附加条件: Cond 数组, 或接收{editRow}并返回Cond数组的函数
    optionConds: {
      type: [Array, Function],
      default: () => [],
      dispatch: true // 分发到底层组件里
    },
    // 级联场景下需要监听的editRow字段(如['customerId']), 变化时底层FastSelect会重新加载选项并清空当前值
    optionDeps: {
      type: Array,
      default: () => [],
      dispatch: true // 分发到底层组件里
    },
    // 单选时, 将选中选项的数据字段映射回填到编辑行的其它列: key为选项数据字段, value为当前行editRow的目标字段
    pickMap: {
      type: Object,
      default: () => ({}),
      dispatch: true // 分发到底层组件里
    }
  },
  data() {
    return {
      loadedOptions: []
    }
  },
  async created() {
    await this.loadOptions()
  },
  methods: {
    /**
     * 从属性中加载options(如果传入的options是FastTableOption类型, 则可能涉及异步加载)
     */
    async loadOptions() {
      const {options, valKey = 'value', labelKey = 'label'} = this
      if (util.isArray(options)) {
        this.loadedOptions = options
      } else if (options instanceof FastTableOption) {
        // 行级依赖选项(optionDeps或函数式optionConds)依赖具体编辑行, 无法在列级别预加载, 正常态直接展示原值
        if (this.isRowDependentOptions()) {
          return
        }
        const query = new Query().setDistinct().setCols([valKey, labelKey])
        const extraConds = this.resolveOptionConds({})
        this.loadedOptions = await options._buildSelectOptions(query, valKey, labelKey, false, this.pickMap, {extraConds})
      }
    },
    isRowDependentOptions() {
      return (Array.isArray(this.optionDeps) && this.optionDeps.length > 0) || util.isFunction(this.optionConds)
    },
    resolveOptionConds(scope) {
      const conds = util.isFunction(this.optionConds) ? this.optionConds(scope) : (this.optionConds || [])
      return (util.isArray(conds) ? conds : []).map(c => Cond.build(c))
    },
    showLabel(fatRow) {
      const {row, editRow, status, config} = fatRow
      const {props = {}} = config[this.prop]
      const {labelKey = 'label', valKey = 'value'} = props
      let val;
      if (status === 'normal') {
        val = row[this.prop];
      } else {
        val = editRow[this.prop];
      }
      return util.escapeLabel(val, this.loadedOptions, valKey, labelKey)
    }
  }
}
</script>

<style scoped>

</style>
