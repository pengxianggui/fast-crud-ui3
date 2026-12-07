<template>
  <div class="fc-table-edit-form-wrapper">
    <el-form ref="editForm"
             class="fc-table-edit-form"
             :model="formData"
             :rules="rules"
             :label-width="option.style.formLabelWidth">
      <el-row v-for="row in localLayout" :key="row.col">
        <el-col v-for="(span, col) in row" :span="span" :key="col">
          <el-form-item :prop="col"
                        :label="config[col].label"
                        :key="col"
                        v-if="canEdit(col)">
            <component :is="config[col].component"
                       v-bind="config[col].props"
                       v-model="formData[col]"
                       style="width: 100%"></component>
          </el-form-item>
          <span v-else>&nbsp;</span>
        </el-col>
      </el-row>
    </el-form>
    <div class="fc-table-edit-form-btns">
      <el-button :size="option.style.size" type="primary" :loading="submitting" @click="submit">{{ t('crud.save') }}</el-button>
      <el-button :size="option.style.size" :disabled="submitting" @click="cancel">{{ t('crud.cancel') }}</el-button>
    </div>
  </div>
</template>

<script>
import {ElMessage} from 'element-plus';
import FastTableOption from "../../../model/fastTableOption.js";
import {isEmpty, GET_ROW} from "../../../util/util";
import {colEditable} from "./util";
import { useI18n } from '../../../i18n/index.js';

export default {
  name: "row-form",
  emits: ['ok', 'cancel'],
  setup() {
    const { t } = useI18n()
    return {
      t
    }
  },
  props: {
    option: FastTableOption,
    config: Object,
    row: Object,
    type: String,
    layout: String
  },
  data() {
    const formData = this.row.editRow
    const ruleMap = {};
    for (const col in this.config) {
      const {component, props: {rules = []}} = this.config[col];
      const props = this.config[col].props || {}
      if (!isEmpty(rules)) {
        rules.forEach(rule => rule[GET_ROW] = (() => formData)) // 为了自定义验证器里能获取到当前行 煞费苦心
        ruleMap[col] = rules;
      }
      // 对于FastObjectPicker、以及配置了pickMap的FastSelect, 需要特别把formData传进去, 以便单选后按pickMap回填
      if (component === 'fast-object-picker' || (component === 'fast-select' && !isEmpty(props.pickMap))) {
        props.pickObject = formData;
      }
    }
    return {
      rules: ruleMap,
      formData: formData,
      submitting: false
    }
  },
  computed: {
    localLayout() {
      let {layout, config} = this;
      const colArr = Object.keys(config);
      if (isEmpty(layout)) {
        layout = colArr.join(",");
      }
      return layout.split(",").map(row => {
        const rowObj = {};
        const cols = row.split("|");
        const perSpan = Math.floor(24 / cols.length);
        for (let i = 0; i < cols.length; i++) {
          const key = cols[i].trim();
          if (rowObj.hasOwnProperty(key)) {
            rowObj[key] += perSpan;
          } else {
            rowObj[key] = perSpan;
          }
        }
        return rowObj;
      })
    }
  },
  methods: {
    /**
     * 是否展示编辑模式
     * @param col 列
     * @param config 列配置
     * @returns {boolean}
     */
    canEdit(col) {
      return colEditable.call(this.option.context, {...this.row, status: this.type}, col);
    },
    cancel() {
      const {context, beforeCancel} = this.option;
      beforeCancel.call(context, {
        fatRows: [this.row],
        rows: [this.row.row],
        status: this.type
      }).then(() => {
        this.$emit('cancel')
      }).catch(() => {
        // 不允许取消
      })
    },
    submit() {
      if (this.submitting) {
        return
      }
      this.submitting = true
      this.$refs['editForm'].validate().then(() => {
        const fn = this.type === 'insert' ? this.option._insertRows : this.option._updateRows;
        return fn.call(this.option, [this.row]).then(() => {
          this.$emit('ok')
        })
      }, () => {
        ElMessage.warning(this.t('crud.form.validateFailed'))
      }).catch((err) => {
        console.error(err)
      }).finally(() => {
        this.submitting = false
      })
    }
  }
}
</script>

<style scoped lang="scss">
.fc-table-edit-form-wrapper {
  .fc-table-edit-form {
    //display: grid;
    //grid-template-columns: 1fr 1fr;
    //column-gap: 20px;
  }

  .fc-table-edit-form-btns {
    display: flex;
    justify-content: right;
  }
}
</style>
