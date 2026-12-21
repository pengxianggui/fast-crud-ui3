<template>
  <div class="fc-stored-btn">
    <el-dropdown :size="size">
      <el-button type="primary" :size="size" :title="activeGroupDescription || undefined">
        <span v-if="showLabel">{{ showLabel }}</span>
        <el-icon v-else>
          <Star/>
        </el-icon>&nbsp;
        <el-icon>
          <arrow-down/>
        </el-icon>
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <!--          <el-dropdown-item @click="clear">清空</el-dropdown-item>-->
          <el-dropdown-item v-for="item in storeGroups" :key="item.label"
                            :style="{color: (groupLabels.indexOf(item.label) > -1) ? '#3f99f5 !important' : ''}"
                            :title="groupDescription(item)"
                            :disabled="!item.compatible"
                            @click="handleClick(item, $event)">
            <el-icon v-show="groupLabels.indexOf(item.label) > -1">
              <Select/>
            </el-icon>
            <span>{{ item.label }}</span>
          </el-dropdown-item>
          <el-dropdown-item divided :disabled="!hasActiveFiltersForSave" @click="toSaveAs">
            {{ t('crud.filter.saveAs') }}
          </el-dropdown-item>
          <el-dropdown-item @click="toCustom">{{ t('crud.filter.custom') }}</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>
<script>
import {nextTick} from "vue"
import {dayjs} from "element-plus"
import {ArrowDown, Star, Select} from "@element-plus/icons-vue"
import { useI18n } from '../../../i18n/index.js'
import * as util from "../../../util/util.js"
import FastTableOption from "../../../model/fastTableOption.js"
import {openDialog} from "../../../util/dialog.js";
import StoredFilterManager from "./stored-filter-manager.vue";
import {buildFilterGroups, buildStoredFilterComponent, getCustomFilterGroups} from "./util.js"

export default {
  name: "stored-filter",
  components: {ArrowDown, Star, Select},
  emits: ['change', 'update:modelValue'],
  setup() {
    const { t } = useI18n()
    return {
      t
    }
  },
  props: {
    // 存筛label名组成的数组, 表示勾选项
    groupLabels: Array,
    size: String,
    tableOption: FastTableOption,
    columnConfig: Object,
    getBaseFilters: {
      type: Function,
      default: () => () => []
    }
  },
  data() {
    return {
      storeGroups: [], // 存筛分组列表。元素格式: {label: '存筛名', filters: [{..}], extra: {}, buildIn: false, compatible: true}
    }
  },
  computed: {
    showLabel() {
      if (util.isEmpty(this.groupLabels)) {
        return ''
      }
      const firstLabel = this.groupLabels[0]
      return firstLabel + (this.groupLabels.length > 1 ? `+${this.groupLabels.length - 1}` : '')
    },
    activeGroupDescription() {
      if (util.isEmpty(this.groupLabels)) {
        return ''
      }
      return this.groupLabels
          .map(label => this.storeGroups.find(item => item.label === label))
          .map(item => this.groupDescription(item))
          .filter(Boolean)
          .join('\n')
    },
    hasActiveFiltersForSave() {
      return this.getActiveFiltersForSave().length > 0 || !util.isEmpty(this.getStoreExtra())
    }
  },
  mounted() {
    nextTick(() => this.init())
  },
  methods: {
    groupDescription(group) {
      if (!util.isString(group?.description) || util.isEmpty(group.description.trim())) {
        return undefined
      }
      return group.description.trim()
    },
    init() {
      this.storeGroups.length = 0
      this.initCreateTimeFilter() // 基于创建时间构造内置存筛
      this.initDevCustomFilter() // 构造开发者预定义存筛
      this.initUserCustomFilter() // 构造用户自定义存筛
      this.storeGroups.sort((a, b) => b.compatible - a.compatible)
    },
    initCreateTimeFilter() {
      const {createTimeField} = this.tableOption
      if (util.isEmpty(createTimeField)) {
        return
      }
      const getFilters = (type) => {
        const createTimeFilter = buildStoredFilterComponent(createTimeField, this.columnConfig, this.tableOption)
        if (util.isNull(createTimeFilter)) {
          return []
        }
        const {props: {valueFormat}} = createTimeFilter
        const end = new Date()
        let start
        if (type === 'day') {
          start = util.getBeginOfDate(end)
        } else if (type === 'week') {
          start = util.getBeginOfWeek(end)
        } else if (type === 'month') {
          start = util.getBeginOfMonth(end)
        }
        createTimeFilter.val = [dayjs(start).format(valueFormat), dayjs(end).format(valueFormat)]
        return [createTimeFilter]
      }

      this.storeGroups.push({
        label: this.t('crud.filter.todayCreate'), buildIn: true, compatible: true, filters: () => {
          return getFilters('day')
        }
      })
      this.storeGroups.push({
        label: this.t('crud.filter.thisWeekCreate'), buildIn: true, compatible: true, filters: () => {
          return getFilters('week')
        }
      })
      this.storeGroups.push({
        label: this.t('crud.filter.thisMonthCreate'), buildIn: true, compatible: true, filters: () => {
          return getFilters('month')
        }
      })
    },
    initDevCustomFilter() {
      const {condGroups = []} = this.tableOption
      const filterGroups = buildFilterGroups(this.tableOption, this.columnConfig, condGroups, true)
      this.storeGroups.push(...filterGroups)
    },
    initUserCustomFilter() {
      const filterGroups = getCustomFilterGroups(this.tableOption, this.columnConfig)
      this.storeGroups.push(...filterGroups)
    },
    handleClick(group, e) {
      const idx = this.groupLabels.indexOf(group.label)
      if (idx > -1) { // 取消
        this.groupLabels.splice(idx, 1)
      } else {
        if (!(e.ctrlKey || e.metaKey)) { // 支持按住ctrl/command点击可以选多个
          this.groupLabels.length = 0
        }
        this.groupLabels.push(group.label)
      }
      this.$emit('change')
    },
    /**
     * 构造“另存为”快照：包含当前非存筛条件以及已选存筛展开后的条件，不包含固定条件和普通 extra。
     */
    getActiveFiltersForSave() {
      const baseFilters = util.isFunction(this.getBaseFilters) ? this.getBaseFilters() : []
      const storedFilters = util.isEmpty(this.groupLabels) ? [] : this.getStoreFilters()
      return [...baseFilters, ...storedFilters]
          .filter(f => !f.disabled && f.isEffective())
          .map(f => util.deepClone(f))
    },
    toSaveAs() {
      const filters = this.getActiveFiltersForSave()
      const extra = util.isEmpty(this.groupLabels) ? {} : this.getStoreExtra()
      if (util.isEmpty(filters) && util.isEmpty(extra)) {
        return
      }
      openDialog({
        component: StoredFilterManager,
        context: this,
        props: {
          tableOption: this.tableOption,
          columnConfig: this.columnConfig,
          storeGroups: this.storeGroups,
          saveAsMode: true,
          presetGroup: {
            label: '',
            description: '',
            filters: util.deepClone(filters),
            extra: util.deepClone(extra),
            buildIn: false,
            compatible: true
          }
        },
        dialogProps: {
          title: this.t('crud.filter.saveAsFilter'),
          width: '60%'
        }
      }).then(() => {
        this.init()
      }).catch(() => {
      })
    },
    toCustom() {
      openDialog({
        component: StoredFilterManager,
        context: this,
        props: {
          tableOption: this.tableOption,
          columnConfig: this.columnConfig,
          storeGroups: this.storeGroups
        },
        dialogProps: {
          title: this.t('crud.filter.customFilter'),
          width: '60%'
        }
      }).then(() => {
        this.init()
      })

    },
    clear() {
      this.groupLabels.length = 0
      this.$emit('change')
    },
    /**
     * 获取生效的筛选项, 通过勾选的存筛组(groupLabels)，从storeGroups中解析出生效的filters并返回
     * @return {*[]}
     */
    getStoreFilters() {
      const effectFilters = []
      if (util.isEmpty(this.storeGroups)) {
        this.init()
      }
      for (const g of this.storeGroups) {
        if (this.groupLabels.indexOf(g.label) === -1) {
          continue
        }
        const filters = util.isFunction(g.filters) ? g.filters.call(this.tableOption.context) : g.filters
        util.assert(util.isArray(filters), `the filters prop of group(${g.label}) is wrong type, it should be a array, or a function that return a array`)
        effectFilters.push(...filters)
      }
      return effectFilters
    },
    /**
     * 获取生效的扩展查询字段，通过勾选的存筛组(groupLabels), 从 storeGroups 中解析出所有生效的 extra，合并后返回
     * @return {{}}
     */
    getStoreExtra() {
      const effectExtra = {}
      for (const g of this.storeGroups) {
        if (this.groupLabels.indexOf(g.label) === -1) {
          continue
        }
        const extra = util.isFunction(g.extra) ? g.extra.call(this.tableOption.context) : g.extra
        if (util.isUndefined(extra) || util.isNull(extra)) {
          continue
        }
        util.assert(util.isObject(extra), `the extra prop of group(${g.label}) is wrong type, it should be a object, or a function that return a object`)
        util.merge(effectExtra, extra, false, false, (obj1, obj2, key) => {
          obj1[key] = obj2[key] // 对于同名的扩展属性，后者优先
        })
      }
      return effectExtra
    }
  }
}
</script>
