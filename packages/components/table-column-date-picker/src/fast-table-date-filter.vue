<template>
  <div class="fc-table-date-filter"
       @mousedown.capture="handleModeSwitchMouseDown"
       @click.capture="handleModeSwitchClick"
       @keydown.capture="handleModeSwitchKeydown">
    <el-input v-if="relativeMode"
              v-model="relativeInputValue"
              class="fc-table-date-filter-relative"
              :clearable="$attrs.clearable !== false"
              :disabled="$attrs.disabled === true"
              :size="$attrs.size"
              :placeholder="t('crud.filter.date.relativePlaceholder')"
              @input="handleRelativeInput"
              @change="handleRelativeChange"
              @clear="handleRelativeClear"
              @keydown.enter="handleRelativeChange(relativeInputValue)">
      <template #prefix>
        <el-icon class="fc-table-date-filter-input-prefix"
                 data-fc-mode-switch
                 role="button"
                 tabindex="0"
                 :aria-label="modeButtonTip"
                 :title="modeButtonTip">
          <Calendar/>
        </el-icon>
      </template>
    </el-input>
    <el-date-picker v-else
                    ref="picker"
                    v-model="absoluteValue"
                    v-bind="pickerProps"
                    @change="handleAbsoluteChange"/>
  </div>
</template>

<script>
import dayjs from 'dayjs'
import {ElMessage} from 'element-plus'
import {Calendar, Timer} from '@element-plus/icons-vue'
import {h} from 'vue'
import {useI18n} from '../../../i18n/index.js'
import {
  normalizeRelativeDateExpression,
  parseRelativeDateExpression,
  resolveRelativeDateExpression
} from '../../../util/relative-date.js'

export default {
  name: 'fast-table-date-filter',
  emits: ['update:modelValue', 'change'],
  setup() {
    const {t} = useI18n()
    return {t}
  },
  props: {
    modelValue: {
      type: [String, Array],
      default: null
    },
    shortcuts: {
      type: Array,
      default: () => []
    }
  },
  data() {
    const parsed = parseRelativeDateExpression(this.modelValue)
    return {
      relativeMode: parsed !== null,
      lastRelativeExpression: parsed?.expression || '',
      relativeInputValue: parsed?.expression || ''
    }
  },
  computed: {
    absoluteValue: {
      get() {
        if (Array.isArray(this.modelValue)) {
          return this.modelValue
        }
        return this.resolveCurrentModelValue()
      },
      set(value) {
        this.relativeMode = false
        this.$emit('update:modelValue', value)
      }
    },
    mappedShortcuts() {
      return this.shortcuts.map(shortcut => {
        if (parseRelativeDateExpression(shortcut.relativeExpr) === null) {
          return shortcut
        }
        return {
          text: shortcut.text,
          value: () => null,
          onClick: () => this.selectRelativeExpression(shortcut.relativeExpr)
        }
      })
    },
    pickerProps() {
      const props = {}
      Object.entries(this.$attrs).forEach(([key, value]) => {
        if (key === 'class' || key === 'style' || key.startsWith('on')) {
          return
        }
        props[key] = value
      })
      props.shortcuts = this.mappedShortcuts
      props.prefixIcon = this.datePickerPrefixIcon
      return props
    },
    datePickerPrefixIcon() {
      const label = this.modeButtonTip
      return {
        name: 'FastTableDateFilterModeIcon',
        render() {
          return h(Timer, {
            class: 'fc-table-date-filter-prefix-icon',
            'data-fc-mode-switch': 'true',
            role: 'button',
            tabindex: '0',
            'aria-label': label,
            title: label
          })
        }
      }
    },
    modeButtonTip() {
      return this.relativeMode ? this.t('crud.filter.date.switchToRange') : this.t('crud.filter.date.switchToRolling')
    }
  },
  watch: {
    modelValue(value) {
      const parsed = parseRelativeDateExpression(value)
      if (parsed) {
        this.relativeMode = true
        this.lastRelativeExpression = parsed.expression
        this.relativeInputValue = parsed.expression
      } else if (typeof value === 'string') {
        this.relativeMode = true
        this.relativeInputValue = value
        this.lastRelativeExpression = ''
      } else {
        this.relativeMode = false
        this.relativeInputValue = ''
        this.lastRelativeExpression = ''
      }
    }
  },
  methods: {
    resolveCurrentModelValue() {
      const range = resolveRelativeDateExpression(this.modelValue)
      if (!range) {
        return null
      }
      const valueFormat = this.$attrs.valueFormat || (
          String(this.$attrs.type || '').includes('datetime')
              ? 'YYYY-MM-DD HH:mm:ss'
              : 'YYYY-MM-DD'
      )
      return [
        dayjs(range.start).format(valueFormat),
        dayjs(range.end).format(valueFormat)
      ]
    },
    emitValue(value) {
      this.$emit('update:modelValue', value)
      this.$emit('change', value)
    },
    isModeSwitchEvent(event) {
      return !!event.target?.closest?.('[data-fc-mode-switch]')
    },
    handleModeSwitchMouseDown(event) {
      if (!this.isModeSwitchEvent(event)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      this.toggleMode()
    },
    handleModeSwitchClick(event) {
      if (!this.isModeSwitchEvent(event)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
    },
    handleModeSwitchKeydown(event) {
      if (!this.isModeSwitchEvent(event) || !['Enter', ' '].includes(event.key)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      this.toggleMode()
    },
    selectRelativeExpression(expression) {
      const normalized = normalizeRelativeDateExpression(expression)
      if (!normalized) {
        return
      }
      this.relativeMode = true
      this.lastRelativeExpression = normalized
      this.relativeInputValue = normalized
      this.emitValue(normalized)
      this.$nextTick(() => this.$refs.picker?.handleClose?.())
    },
    handleRelativeInput(value) {
      const normalized = normalizeRelativeDateExpression(value)
      if (normalized) {
        this.lastRelativeExpression = normalized
      }
      this.$emit('update:modelValue', normalized || value)
    },
    handleRelativeChange(value) {
      if (value === '' || value === null || value === undefined) {
        this.emitValue('')
        return
      }
      const normalized = normalizeRelativeDateExpression(value)
      if (!normalized) {
        ElMessage.warning(this.t('crud.filter.date.invalidRelative'))
        return
      }
      this.lastRelativeExpression = normalized
      this.relativeInputValue = normalized
      this.emitValue(normalized)
    },
    handleRelativeClear() {
      this.relativeInputValue = ''
      this.emitValue('')
    },
    handleAbsoluteChange(value) {
      this.relativeMode = false
      this.$emit('change', value)
    },
    toggleMode() {
      if (this.relativeMode) {
        const range = this.resolveCurrentModelValue()
        this.relativeMode = false
        this.emitValue(range)
        return
      }
      this.relativeMode = true
      this.relativeInputValue = this.lastRelativeExpression
      if (this.lastRelativeExpression) {
        this.emitValue(this.lastRelativeExpression)
      }
    }
  }
}
</script>

<style scoped lang="scss">
.fc-table-date-filter {
  display: block;
  width: 100%;
  min-width: 0;

  .fc-table-date-filter-relative {
    width: 100%;
  }

  :deep(.el-date-editor) {
    width: 100%;
  }
}

:deep(.fc-table-date-filter-prefix-icon),
:deep(.fc-table-date-filter-input-prefix) {
  color: var(--el-color-primary);
  cursor: pointer;
}

</style>
