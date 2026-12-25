<template>
  <DemoFrame
    name="visible"
    index="02"
    title="可见时激活：hydrateOnVisible"
    tag="hydrateOnVisible({ rootMargin: '0px', threshold: 0.1 })"
    scenario="首屏之外、需要滚动才能看到的长列表、图文详情、评论区块，可以显著降低首屏水合成本。"
    :notes="notes"
    :code="code"
    :hydrated="hydrated"
    :hydrated-at="hydratedAt"
    :note="note"
  >
    <template #status>
      <span class="status-item">条件：占位元素进入视口</span>
    </template>

    <template #controls>
      <button type="button" class="btn btn--ghost" data-scroll-trigger @click="scrollToPanel">
        滚动到占位区域
      </button>
      <span class="status-item">也可以手动向下滚动触发 IntersectionObserver</span>
    </template>

    <div ref="stageRef">
      <div class="scroll-spacer">
        <strong>↓ 继续向下滚动</strong>
        <span>占位区域下方的组件只有在进入视口时才会水合</span>
      </div>

      <LazyVisible strategy="hydrateOnVisible" :notify="markHydrated" />
    </div>
  </DemoFrame>
</template>

<script setup>
import { defineAsyncComponent, ref } from 'vue'
import DemoFrame from '@/components/DemoFrame.vue'
import { hydrateOnVisible } from '@/strategies'
import { useHydrationState } from '@/useHydrationState'

const { hydrated, hydratedAt, note, markHydrated } = useHydrationState()
const stageRef = ref(null)

// hydrateOnVisible：用 IntersectionObserver 监听组件根节点；
// 若元素本来就在视口内（或挂载时已可见），Vue 会立即水合，避免白屏等待。
const LazyVisible = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnVisible({ rootMargin: '0px', threshold: 0.1 }),
})

function scrollToPanel() {
  stageRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

const notes = [
  'rootMargin 可提前触发（如 200px），让水合在元素真正出现前完成，代价是更早占用主线程。',
  'threshold 取值影响“多大比例可见”才触发，示例用 0.1 避免轻微遮挡就触发。',
  '元素在视口内会立即水合，因此首屏内的区块用这个策略等于没有延迟。',
]

const code = `import { defineAsyncComponent, hydrateOnVisible } from 'vue'

const LazyVisible = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnVisible({
    rootMargin: '0px',
    threshold: 0.1,
  }),
})`
</script>
