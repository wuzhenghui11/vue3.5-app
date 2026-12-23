<template>
  <div class="base-button-demo">
    <div class="button-stage">
      <button
        class="base-button"
        :class="[`base-button--${variant}`, `base-button--${size}`]"
        :type="htmlType"
        :disabled="disabled"
        v-bind="forwardedAttrs"
        @click="onNativeClick"
      >
        <slot />
      </button>
      <div class="button-hint">
        原生 button 已接收从 MyButton 透传下来的 props 与 attrs
      </div>
    </div>

    <div class="received-panel">
      <div class="received-head">
        <span class="received-title">BaseButton 接收结果</span>
        <span class="count-badge count-props">props × {{ propEntries.length }}</span>
        <span class="count-badge count-attrs">attrs × {{ attrEntries.length }}</span>
        <span class="count-badge count-events">
          事件监听 × {{ listenerEntries.length + 1 }}
        </span>
      </div>

      <div class="received-section">
        <div class="section-label">① 自动匹配为 props（MyButton 未声明、BaseButton 已声明）</div>
        <div class="entry-list">
          <div v-for="entry in propEntries" :key="entry.key" class="entry">
            <code>{{ entry.key }}</code>
            <span class="entry-value">{{ entry.value }}</span>
          </div>
        </div>
      </div>

      <div class="received-section">
        <div class="section-label">② 其余 attrs（保留在 $attrs，并落到原生 button）</div>
        <div v-if="attrEntries.length" class="entry-list">
          <div v-for="entry in attrEntries" :key="entry.key" class="entry">
            <code>{{ entry.key }}</code>
            <span class="entry-value">{{ entry.value }}</span>
          </div>
        </div>
        <div v-else class="empty">没有额外的 attrs</div>
      </div>

      <div class="received-section">
        <div class="section-label">③ 事件侦听器（BaseButton 接收并可主动触发）</div>
        <div class="entry-list">
          <div class="entry">
            <code>click</code>
            <span class="entry-value">
              通过 defineEmits 声明接收；已触发 {{ clickCount }} 次
            </span>
          </div>
          <div v-for="listener in listenerEntries" :key="listener.key" class="entry">
            <code>{{ listener.eventName }}</code>
            <span class="entry-value">
              MyButton 未声明，保留在 attrs（{{ listener.key }}）；已触发
              {{ customPingCount }} 次
            </span>
          </div>
          <div v-if="!listenerEntries.length" class="empty">没有额外的透传事件侦听器</div>
        </div>

        <div class="listener-actions">
          <button
            type="button"
            class="trigger-custom"
            :disabled="!listenerEntries.length"
            @click="triggerPassthroughListeners"
          >
            触发透传事件 custom-ping
          </button>
          <span class="listener-hint">由 BaseButton 调用 attrs.onCustomPing 触发</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, useAttrs, watch } from 'vue'

defineOptions({
  name: 'BaseButton',
  // 接收端需要把非 props 的 attrs 展示出来并按需绑定到原生 button，因此关闭自动继承
  inheritAttrs: false,
})

// BaseButton 显式声明这些 props，用来接收从 MyButton 自动透传下来的同名属性
const props = defineProps({
  variant: {
    type: String,
    default: 'default',
  },
  size: {
    type: String,
    default: 'medium',
  },
  htmlType: {
    type: String,
    default: 'button',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

// click 是 BaseButton 自己声明的事件，与保留在 attrs 中的未声明事件区分展示
const emit = defineEmits(['click'])

const attrs = useAttrs()
const clickCount = ref(0)
const customPingCount = ref(0)

function formatValue(value) {
  if (typeof value === 'undefined') return 'undefined'
  if (typeof value === 'string' || typeof value === 'boolean') return String(value)
  if (typeof value === 'function') return '[Function]'
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

// 展示所有接收到的 props（包含未传值时的默认值）
const propEntries = computed(() =>
  Object.entries(props).map(([key, value]) => ({
    key,
    value: formatValue(value),
  })),
)

// 事件监听器单独归类，其余 attrs 原样展示
const attrEntries = computed(() =>
  Object.entries(attrs)
    .filter(([key, value]) => !(key.startsWith('on') && typeof value === 'function'))
    .map(([key, value]) => ({
      key,
      value: formatValue(value),
    })),
)

function toEventName(attrKey) {
  return attrKey
    .slice(2)
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

// 例如父组件写的 @custom-ping，会变成 attrs.onCustomPing
const listenerEntries = computed(() =>
  Object.entries(attrs)
    .filter(([key, value]) => key.startsWith('on') && typeof value === 'function')
    .map(([key, handler]) => ({
      key,
      eventName: toEventName(key),
      handler,
    })),
)

// 非事件 attrs 原样绑定到原生 button；class / title / data-* 都会落到这个按钮上
const forwardedAttrs = computed(() => {
  const result = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith('on') && typeof value === 'function') continue
    result[key] = value
  }
  return result
})

function logReceived(stage) {
  console.group(`[BaseButton] ${stage}：接收到的透传结果`)
  console.log(
    '① 自动匹配为 props（MyButton 未声明、BaseButton 已声明）：',
    {
      variant: props.variant,
      size: props.size,
      htmlType: props.htmlType,
      disabled: props.disabled,
    },
  )
  console.log(
    '② 其余 attrs（保留在 $attrs）：',
    Object.fromEntries(attrEntries.value.map((entry) => [entry.key, entry.value])),
  )
  console.log(
    '③ 事件：click 由 defineEmits 声明接收；attrs 中的透传监听器 =',
    listenerEntries.value.map((entry) => `${entry.eventName}（${entry.key}）`),
  )
  console.groupEnd()
}

function onNativeClick(event) {
  if (props.disabled) return
  clickCount.value += 1
  const payload = {
    event: 'click',
    source: 'BaseButton 原生 button',
    targetTag: event.currentTarget?.tagName,
    at: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
  }
  console.log('[BaseButton] 原生按钮 click → emit("click") 交给 MyButton 处理', payload)
  emit('click', payload)
}

function triggerPassthroughListeners() {
  if (!listenerEntries.value.length) return

  for (const listener of listenerEntries.value) {
    const payload = {
      event: listener.eventName,
      source: 'BaseButton 主动调用 attrs 中的监听器',
      at: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
    }
    customPingCount.value += 1
    console.log(
      `[BaseButton] 调用透传事件监听 attrs.${listener.key} → 触发 ${listener.eventName}`,
      payload,
    )
    listener.handler(payload)
  }
}

onMounted(() => logReceived('首次挂载'))

// 父组件动态修改 variant / size / disabled / attrs 时，同步输出最新接收结果
watch(
  () => [
    props.variant,
    props.size,
    props.disabled,
    attrs.class,
    attrs.title,
    attrs['data-role'],
  ],
  () => logReceived('响应更新'),
)
</script>

<style lang="less" scoped>
.base-button-demo {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-start;
}

.button-stage {
  display: flex;
  flex: 1 1 200px;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.base-button {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: @radius-lg;
  transition:
    color 0.2s,
    background-color 0.2s,
    border-color 0.2s,
    box-shadow 0.2s;
}

.base-button:focus-visible {
  outline: 2px solid @demo-primary;
  outline-offset: 2px;
}

.base-button--primary {
  color: @color-white;
  background: @demo-primary;
  border-color: @demo-primary;
}

.base-button--primary:hover:not(:disabled) {
  background: #4096ff;
  border-color: #4096ff;
}

.base-button--ghost {
  color: @demo-primary;
  background: @color-white;
  border-color: @demo-primary;
}

.base-button--ghost:hover:not(:disabled) {
  color: #0958d9;
  border-color: #0958d9;
}

.base-button--default {
  color: inherit;
  background: @color-white;
  border-color: @demo-border;
}

.base-button--default:hover:not(:disabled) {
  color: @demo-primary;
  border-color: @demo-primary;
}

.base-button--small {
  padding: 4px 10px;
  font-size: 12px;
}

.base-button--medium {
  padding: 8px 16px;
  font-size: 14px;
}

.base-button--large {
  padding: 10px 20px;
  font-size: 16px;
}

.base-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.button-hint {
  max-width: 220px;
  font-size: 12px;
  line-height: 1.6;
  color: @color-text-secondary;
}

.received-panel {
  flex: 2 1 360px;
  min-width: 0;
  padding: 12px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-lg;
}

.received-head {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-bottom: 12px;
}

.received-title {
  margin-right: auto;
  font-weight: 600;
}

.count-badge {
  padding: 1px 8px;
  font-size: 12px;
  border: 1px solid transparent;
  border-radius: 999px;
}

.count-props {
  color: #0958d9;
  background: #e6f4ff;
  border-color: #91caff;
}

.count-attrs {
  color: #531dab;
  background: #f9f0ff;
  border-color: #d3adf7;
}

.count-events {
  color: #389e0d;
  background: #f6ffed;
  border-color: #b7eb8f;
}

.received-section + .received-section {
  padding-top: 10px;
  margin-top: 10px;
  border-top: 1px dashed @demo-border;
}

.section-label {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  color: @color-text-secondary;
}

.entry-list {
  display: grid;
  gap: 6px;
}

.entry {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: baseline;
  font-size: 12px;
  line-height: 1.6;
}

.entry code {
  padding: 1px 6px;
  color: #c41d7f;
  background: @color-bg-muted;
  border-radius: @radius-sm;
}

.entry-value {
  min-width: 0;
  overflow-wrap: anywhere;
}

.empty {
  font-size: 12px;
  color: @color-text-secondary;
}

.listener-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 10px;
}

.trigger-custom {
  padding: 4px 10px;
  font-size: 12px;
  color: #531dab;
  cursor: pointer;
  background: #f9f0ff;
  border: 1px solid #d3adf7;
  border-radius: @radius-md;
}

.trigger-custom:hover:not(:disabled) {
  background: #efdbff;
  border-color: #b37feb;
}

.trigger-custom:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.listener-hint {
  font-size: 12px;
  color: @color-text-secondary;
}
</style>
