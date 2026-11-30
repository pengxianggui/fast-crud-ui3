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
          <el-date-picker v-model="row['editRow'][prop]"
                          v-bind="row['config'][prop]['props']"
                          :ref="prop + $index"
                          @change="(val) => handleChange(val, {row, column, $index})"
                          @blur="(event) => handleBlur(event, {row, column, $index})"
                          @focus="(event) => handleFocus(event, {row, column, $index})"/>
        </slot>
      </slot>
    </template>
  </el-table-column>
</template>

<script>
import tableColumn from "../../../mixins/table-column"
import {defaultIfBlank, formatToLocalTime} from "../../../util/util.js";

export default {
  name: "FastTableColumnDatePicker",
  mixins: [tableColumn],
  props: {
    minWidth: {
      type: String,
      default: () => '150px'
    }
  },
  methods: {
    showLabel(fatRow) {
      const {row, editRow, status, config} = fatRow;
      const value = (status === 'normal' ? row[this.prop] : editRow[this.prop]);
      const {type='date', format} = config[this.prop]['props']
      return formatToLocalTime(value, defaultIfBlank(format, type === 'datetime' ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'));
    }
  }
}
</script>

<style scoped>

</style>
