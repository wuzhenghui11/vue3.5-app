<template>
  <DemoFrame
    name="custom"
    index="05"
    title="自定义激活策略：hydrateOnCustom"
    tag="hydrateOnCustom({ eventName, evaluate, onReject })"
    scenario="需要结合权限、AB 实验、登录态、业务事件或异步接口判断的场景，例如登录后才需要的编辑器、灰度放量的新模块。"
    :notes="notes"
    :code="code"
    :hydrated="hydrated"
    :hydrated-at="hydratedAt"
    :note="note"
  >
    <template #status>
      <span class="status-item">
        判定结果：<strong data-decide>{{ allowed ? '允许水合' : '拒绝水合' }}</strong>
      </span>
      <span class="status-item">拒绝次数：<strong data-reject-count>{{ rejectCount }}</strong></span>
      <span class="status-item">最近决策：{{ lastDecision || '尚未派发事件' }}</span>
    </template>

    <template #controls>
      <label>
        <input v-model="allowed" type="checkbox" data-allow-toggle />
        模拟业务条件（权限 / AB 分组）满足
      </label>
      <button type="button" class="btn" data-dispatch @click="dispatchCustomEvent">
        派发自定义事件 role:check
      </button>
    </template>

    <LazyCustom strategy="hydrateOnCustom" :notify="markHydrated" />
  </DemoFrame>
</template>

<script setup>
import { defineAsyncComponent, ref } from 'vue'
import DemoFrame from '@/components/DemoFrame.vue'
import { hydrateOnCustom } from '@/strategies'
import { useHydrationState } from '@/useHydrationState'

const EVENT_NAME = 'hydrate:custom'

const { hydrated, hydratedAt, note, markHydrated } = useHydrationState()
const allowed = ref(false)
const rejectCount = ref(0)
const lastDecision = ref('')

// 自定义策略是一个返回 (hydrate, forEach) => cleanup 的函数，
// 只要在任意时机调用 hydrate() 即可完成水合，判断逻辑完全由业务决定。
const LazyCustom = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnCustom({
    eventName: EVENT_NAME,
    // 可替换为权限接口、AB 分组、登录态等判断，支持返回 Promise
    evaluate: () => allowed.value,
    onReject: () => {
      rejectCount.value += 1
      lastDecision.value = '条件不满足，保持 SSR 静态状态'
    },
  }),
})

function dispatchCustomEvent() {
  window.dispatchEvent(
    new CustomEvent(EVENT_NAME, { detail: { source: 'custom-demo', at: Date.now() } }),
  )
  if (allowed.value) {
    lastDecision.value = '条件满足，已请求水合'
  }
}

const notes = [
  '策略函数签名固定为 (hydrate, forEach) => cleanup；务必在组件卸载时执行 cleanup，避免事件监听泄漏。',
  '内部用一次性标记防止重复水合；evaluate 支持异步，但异常要自行兜底，否则会静默失败。',
  '适合与业务强绑定的组件；通用的可见、空闲、交互场景优先用 Vue 内置策略，减少自定义成本。',
]

const code = `import { defineAsyncComponent } from 'vue'
import { hydrateOnCustom } from '@/strategies'

const LazyCustom = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnCustom({
    eventName: 'hydrate:custom',
    evaluate: () => checkPermission(),   // 可返回 Promise<boolean>
    onReject: () => recordReject(),
  }),
})`
</script>
