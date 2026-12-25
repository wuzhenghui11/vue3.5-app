<template>
  <DemoFrame
    name="interaction"
    index="03"
    title="交互时激活：hydrateOnInteraction"
    tag="hydrateOnInteraction(['click', 'mouseover', 'focusin', 'touchstart'])"
    scenario="交互入口明确但点击率不高的组件，例如展开详情、弹窗触发器、收藏按钮、折叠面板。"
    :notes="notes"
    :code="code"
    :hydrated="hydrated"
    :hydrated-at="hydratedAt"
    :note="note"
  >
    <template #status>
      <span class="status-item">条件：组件上首次 click / mouseover / focusin / touchstart</span>
    </template>

    <template #controls>
      <button type="button" class="btn btn--ghost" data-focus-trigger @click="focusCounter">
        把焦点移到计数按钮
      </button>
      <span class="status-item">
        先直接点下面的计数按钮：第一次点击只负责水合，Vue 会重放这次点击，计数从 0 变 1
      </span>
    </template>

    <div ref="stageRef">
      <LazyInteraction strategy="hydrateOnInteraction" :notify="markHydrated" />
    </div>
  </DemoFrame>
</template>

<script setup>
import { defineAsyncComponent, ref } from 'vue'
import DemoFrame from '@/components/DemoFrame.vue'
import { hydrateOnInteraction } from '@/strategies'
import { useHydrationState } from '@/useHydrationState'

const { hydrated, hydratedAt, note, markHydrated } = useHydrationState()
const stageRef = ref(null)

// hydrateOnInteraction 必须显式传事件名数组；不传等于不监听任何事件，组件永远不会水合。
// 触发后 Vue 会移除监听并重放该次交互事件，所以“第一次点击”不会丢失。
const LazyInteraction = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnInteraction(['click', 'mouseover', 'focusin', 'touchstart']),
})

function focusCounter() {
  stageRef.value?.querySelector('[data-counter]')?.focus()
}

const notes = [
  '必须显式传入事件名数组，空数组会导致策略不生效且不报错，这是最容易踩的坑。',
  'mouseover 会让“鼠标划过”也算交互，桌面端可只保留 click / focusin 以降低误触。',
  '适合“用户主动触发才有意义”的组件；如果内容本身需要立刻可读，仍应先渲染、再按需水合。',
]

const code = `import { defineAsyncComponent, hydrateOnInteraction } from 'vue'

const LazyInteraction = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnInteraction([
    'click',
    'mouseover',
    'focusin',
    'touchstart',
  ]),
})`
</script>
