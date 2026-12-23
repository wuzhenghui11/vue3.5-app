<template>
  <!--
    唯一根节点是 BaseButton，且未设置 inheritAttrs: false：
    未在 MyButton 声明的 attrs 与事件监听器会自动透传到 BaseButton。
  -->
  <BaseButton @click="handleClick">
    <span class="my-button-content">
      <span class="my-button-label">
        <!-- label 是 MyButton 已声明的 prop，在内部消费，不会到达 BaseButton -->
        <slot>{{ label }}</slot>
      </span>
      <!-- badge 同样是 MyButton 已声明的 prop，只在 MyButton 内部渲染 -->
      <span v-if="badge" class="my-button-badge">{{ badge }}</span>
    </span>
  </BaseButton>
</template>

<script setup>
import { onMounted, useAttrs, watch } from 'vue'
import BaseButton from './BaseButton.vue'

defineOptions({
  name: 'MyButton',
})

// 显式声明的 props：Vue 会把 label、badge 从 attrs 中剔除，交给 MyButton 自己消费
const props = defineProps({
  label: {
    type: String,
    default: '按钮',
  },
  badge: {
    type: String,
    default: '',
  },
})

// 显式声明的 emits：父组件的 @click 会被 MyButton 消费，不会出现在 attrs 中
const emit = defineEmits(['click'])
const CONSUMED_PROPS = ['label', 'badge']
const CONSUMED_EMITS = ['click']

const attrs = useAttrs()

// 只负责把声明事件 click 向上转发；透传监听器则自动留给 BaseButton
function handleClick(payload) {
  console.log('[MyButton] 收到 BaseButton 的 click，重新 emit("click") 给父组件', payload)
  emit('click', payload)
}

function logConsumedAndPassed(stage) {
  const attrKeys = Object.keys(attrs)
  const listenerKeys = attrKeys.filter(
    (key) => key.startsWith('on') && typeof attrs[key] === 'function',
  )
  const baseButtonPropCandidates = attrKeys.filter((key) =>
    ['variant', 'size', 'disabled', 'htmlType'].includes(key),
  )
  const otherAttrKeys = attrKeys.filter(
    (key) => !baseButtonPropCandidates.includes(key) && !listenerKeys.includes(key),
  )

  console.group(`[MyButton] ${stage}：attribute 消费与透传`)
  console.log(
    `被 MyButton 消费的声明 props（不进入 $attrs）：${CONSUMED_PROPS.join(', ')}`,
    { label: props.label, badge: props.badge },
  )
  console.log(
    `被 MyButton 消费的声明 emits（监听器不会被当作属性透传）：${CONSUMED_EMITS.map((name) => `@${name}`).join(', ')}`,
  )
  console.log(`attrs.onClick 是否存在：${'onClick' in attrs}（false 说明父级 @click 已被 MyButton 消费）`)
  console.log('成功透传给 BaseButton 的全部 attrs 键：', attrKeys)
  console.log(
    '其中将由 BaseButton 声明为 props：',
    baseButtonPropCandidates,
  )
  console.log('其中保留为 BaseButton attrs：', otherAttrKeys)
  console.log(
    '其中未声明的事件侦听器（作为 attrs 到达 BaseButton）：',
    listenerKeys,
  )
  console.groupEnd()
}

onMounted(() => logConsumedAndPassed('首次挂载'))

// 父组件切换 variant / size / disabled 等属性时重新打印透传结果
watch(
  () => [attrs.variant, attrs.size, attrs.disabled, attrs.class, attrs.title],
  () => logConsumedAndPassed('attrs 响应更新'),
)
</script>

<style scoped>
.my-button-content {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
}

.my-button-label {
  line-height: 1;
}

.my-button-badge {
  padding: 1px 6px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.4;
  border: 1px solid currentColor;
  border-radius: 999px;
  opacity: 0.85;
}
</style>
