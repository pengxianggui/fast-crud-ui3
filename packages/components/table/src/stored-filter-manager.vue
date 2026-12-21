<template>
  <div class="fc-stored-filter-manager">
    <div class="fc-stored-filter-manager-btns">
      <el-button :icon="Plus" type="primary" plain @click="addStoreGroup" v-if="!saveAsMode">{{ t('crud.filter.add') }}</el-button>
      <el-button type="success" plain @click="saveStoreGroup">{{ t('crud.save') }}</el-button>
    </div>
    <template v-for="g in visibleGroups">
      <el-card class="fc-stored-filter-item" shadow="hover">
        <template #header>
          <div class="fc-stored-filter-item-header">
            <div style="display: flex">
              <el-input class="fc-stored-filter-item-label" :placeholder="t('crud.filter.groupNamePlaceholder')" v-model="g.label"
                        :disabled="g.buildIn" ref="groupNameInput"/>&nbsp;
              <el-alert type="warning" :closable="false" show-icon v-if="!g.compatible">{{ t('crud.filter.incompatibleFilter') }}
              </el-alert>
            </div>
            <el-button type="danger" link @click="delStoreGroup(g)" v-if="!g.buildIn && !saveAsMode">{{ t('crud.delete') }}</el-button>
          </div>
        </template>
        <el-input v-if="!g.buildIn" class="fc-stored-filter-item-description"
                  type="textarea" :autosize="{minRows: 1, maxRows: 3}" maxlength="100" show-word-limit
                  :placeholder="t('crud.filter.groupDescriptionPlaceholder')"
                  v-model="g.description"></el-input>
        <div class="fc-dynamic-filter-list">
          <!-- TODO 除了支持渲染 extra, 还应支持新增存筛时，手选 extra 中定义的字段。思路：
                对 tableOption 中的condExtra 格式做一个大升级，不仅仅是纯key-value 的键值对了，还得提供 label、甚至组件信息，拔高到和 Filter 同等结构 -->
          <el-button link v-for="(val, key) in g.extra" class="fc-dynamic-filter-open-btn">
            {{key}} = {{val}}
          </el-button>
          <span style="margin-right: 10px; color: #909090;" v-if="g.extra">{{ t('crud.filter.and') }}</span>
          <el-popover class="fc-stored-filter-item-cond" popper-style="max-width: none; width: auto; z-index: 3000"
                      v-for="(f, index) in g.filters" :key="f.col + '.' + index" :disabled="g.buildIn">
            <template v-slot:reference>
              <div class="fc-dynamic-filter-btns">
                <el-button link class="fc-dynamic-filter-open-btn">
                  {{ f.condMsg }}
                </el-button>
                <el-button link class="fc-dynamic-filter-del-btn" :icon="Close" v-if="!g.buildIn"
                           @click.stop="delConfig(index, g.filters)"></el-button>

                <span style="margin-right: 10px; color: #909090;">{{ t('crud.filter.and') }}</span>
              </div>
            </template>
            <component class="component" :is="f.component" v-model="f.val" v-bind="f.props" :teleported="false" @change="onChange(f)"
                       v-if="f.opt !== Opt.NULL && f.opt !== Opt.NNULL && f.opt !== Opt.EMPTY && f.opt !== Opt.NEMPTY"/>
          </el-popover>

          <el-dropdown max-height="200px" @command="(col) => handleAddCond(col, g)" v-if="!g.buildIn">
            <el-link :icon="Plus"></el-link>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="col in colsOption" :command="col.value">{{ col.label }}</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-card>
    </template>
    <el-button style="text-decoration: underline;" link @click="() => hiddenBuildIn = !hiddenBuildIn" v-if="!saveAsMode">
      {{ hiddenBuildIn ? t('crud.filter.show') : t('crud.filter.hide') }} {{ t('crud.filter.builtInFilterGroups') }}
    </el-button>
  </div>
</template>

<script>
import {nextTick} from "vue";
import {Close, Plus} from "@element-plus/icons-vue";
import FastTableOption from '../../../model/fastTableOption.js'
import Opt from '../../../model/opt.js'
import {buildStoredFilterComponent, setCustomFilterGroups} from "./util.js";
import * as util from "../../../util/util.js";
import {ElMessage} from "element-plus";
import { useI18n } from '../../../i18n/index.js'

export default {
  name: "stored-filter-manager",
  emits: ['ok'],
  setup() {
    const { t } = useI18n()
    return {
      t
    }
  },
  props: {
    tableOption: FastTableOption,
    columnConfig: Object,
    storeGroups: Array,
    saveAsMode: {
      type: Boolean,
      default: false
    },
    presetGroup: {
      type: Object,
      default: null
    }
  },
  data() {
    const groups = util.deepClone(this.storeGroups) // 避免修改外部
    groups.forEach(g => {
      if (!util.isString(g.description)) {
        g.description = ''
      }
      if (util.isFunction(g.filters)) { // 瞬化某些filter
        g.filters = g.filters()
      }
    })
    if (this.presetGroup) {
      groups.unshift({
        ...util.deepClone(this.presetGroup),
        buildIn: false,
        compatible: true,
        saveAsPreset: true
      })
    }
    return {
      hiddenBuildIn: true,
      groups: groups.sort((a, b) => a.buildIn - b.buildIn)
    }
  },
  computed: {
    Plus() {
      return Plus
    },
    Close() {
      return Close
    },
    Opt() {
      return Opt
    },
    visibleGroups() {
      if (this.saveAsMode) {
        return this.groups.filter(g => g.saveAsPreset === true)
      }
      return this.groups.filter(g => this.hiddenBuildIn === false || g.buildIn === false)
    },
    colsOption() {
      return Object.entries(this.columnConfig).map(([col, config]) => {
        const {customConfig: {label}} = config
        return {value: col, label: label}
      })
    },
  },
  async created() {
    // 刷新条件显示
    for (let i = 0; i < this.groups.length; i++) {
      for (let j = 0; j < this.groups[i].filters.length; j++) {
        await this.groups[i].filters[j].updateCondMsg()
      }
    }
  },
  mounted() {
    if (this.saveAsMode) {
      nextTick(() => {
        const input = Array.isArray(this.$refs.groupNameInput)
            ? this.$refs.groupNameInput[0]
            : this.$refs.groupNameInput
        requestAnimationFrame(() => input?.focus?.())
      })
    }
  },
  methods: {
    onChange(filter) {
      filter.updateCondMsg()
    },
    async handleAddCond(col, storeGroup) {
      const filter = buildStoredFilterComponent(col, this.columnConfig, this.tableOption)
      if (!util.isEmpty(filter)) {
        await filter.updateCondMsg()
        storeGroup.filters.push(filter)
      }
    },
    delConfig(index, filters) {
      filters.splice(index, 1)
    },
    addStoreGroup() {
      this.groups.unshift({
        label: '',
        description: '',
        filters: [],
        buildIn: false,
        compatible: true
      })
    },
    /**
     * 删除存筛: 只能删除自定义
     */
    delStoreGroup(group) {
      this.groups = this.groups.filter(g => g !== group)
    },
    /**
     * 保存自定义存筛到localStorage中，注意: 只保存自定义的
     */
    saveStoreGroup() {
      const toBeSavedGroups = this.groups.filter(g => g.buildIn === false)
      const labels = this.groups.map(g => g.label)
      const duplicateLabel = labels.filter((l, i) => labels.indexOf(l) !== i)
      // check
      util.assertTip(util.isEmpty(duplicateLabel), this.t('crud.filter.duplicateGroupName', {
        labels: [...new Set(duplicateLabel)].join(', ')
      }))
      for (let i = 0; i < toBeSavedGroups.length; i++) {
        const {label, filters} = toBeSavedGroups[i]
        const description = util.isString(toBeSavedGroups[i].description) ? toBeSavedGroups[i].description : ''
        util.assertTip(!util.isEmpty(label), this.t('crud.filter.groupNameRequired'))
        util.assertTip(label.length <= 10, this.t('crud.filter.groupNameMaxLength', {max: 10, label}))
        util.assertTip(description.length <= 100, this.t('crud.filter.groupDescriptionMaxLength', {
          max: 100,
          label
        }))
        util.assertTip(!util.isEmpty(filters), this.t('crud.filter.groupFiltersRequired', {label}))
        util.assertTip(filters.every(f => f.isEffective()), this.t('crud.filter.groupFiltersInvalid', {label}))
      }
      setCustomFilterGroups(this.tableOption, toBeSavedGroups)
      ElMessage.success(this.t('crud.operation.saveSuccess'))
      this.$emit('ok')
    }
  }
}
</script>

<style scoped lang="scss">
.fc-stored-filter-manager {
  .fc-stored-filter-manager-btns {
    margin-bottom: 20px;
  }

  .fc-stored-filter-item {
    margin: 10px 0;

    :deep(.fc-stored-filter-item-header) {
      display: flex;
      justify-content: space-between;
    }

    .fc-stored-filter-item-label {
      width: 200px;
    }

    .fc-stored-filter-item-description {
      margin-bottom: 10px;
    }

    .fc-dynamic-filter-list {
      display: flex;
      flex-wrap: wrap;
      column-gap: 5px;
      align-items: center;

      .fc-dynamic-filter-btns {
        display: flex;
        align-items: center;

        &:hover {
          .fc-dynamic-filter-open-btn {
            text-decoration: underline;
          }

          .fc-dynamic-filter-del-btn {
            //display: inline-block;
            visibility: visible;
          }
        }
      }

      .fc-dynamic-filter-open-btn {
        color: gray;
        padding: 3px 5px;
        border: 1px solid #cacaca;
        border-radius: 3px;
        font-size: 15px !important;
      }

      .fc-dynamic-filter-del-btn {
        visibility: hidden;
        margin-left: 5px;
        padding: 5px 0;
        color: #8d4343;
        font-size: 13px !important;
      }

      .fc-dynamic-filter-clear-btn {
        font-size: 13px !important;
        margin-left: 3px;
      }
    }

    .component {
      margin: 10px 0;
      max-width: 420px;
      max-height: 300px;
      overflow: auto;

      :deep(.fc-checkbox-group) {
        display: block;
      }

      :deep(.fc-checkbox-group .el-checkbox) {
        display: block;
      }

    }
  }
}
</style>
