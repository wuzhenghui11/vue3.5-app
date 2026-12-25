<template>
  <DemoFrame
    name="idle"
    index="01"
    title="空闲时激活：hydrateOnIdle"
    tag="hydrateOnIdle(2000)"
    scenario="首屏内容不急交互、希望优先保证首屏流畅度的区块，例如页脚推荐位、帮助信息、次要统计卡片。"
    :notes="notes"
    :code="code"
    :hydrated="hydrated"
    :hydrated-at="hydratedAt"
    :note="note"
  >
    <template #status>
      <span class="status-item">条件：浏览器空闲或到达 2000ms 上限</span>
    </template>

    <template #controls>
      <span class="status-item">
        打开 DevTools Performance 录制，可以看到水合工作被推迟到主线程空闲帧
      </span>
    </template>

    <LazyIdle strategy="hydrateOnIdle" :notify="markHydrated" />
  </DemoFrame>
</template>

<script setup>
import { defineAsyncComponent } from 'vue'
import DemoFrame from '@/components/DemoFrame.vue'
import { hydrateOnIdle } from '@/strategies'
import { useHydrationState } from '@/useHydrationState'

const { hydrated, hydratedAt, note, markHydrated } = useHydrationState()

// hydrateOnIdle(timeout)：内部使用 requestIdleCallback；
// 不支持该 API 的浏览器会降级为 setTimeout(cb, 1)，timeout 是“最晚也要水合”的兜底上限。
const LazyIdle = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnIdle(2000),
})

const notes = [
  '水合时机不可预测：空闲多久取决于设备性能与主线程任务，只保证不会阻塞首屏关键任务。',
  '务必设置 timeout 兜底，否则长时间繁忙的页面可能永远不水合。',
  '适合“可见但暂时不需要交互”的内容；需要尽快响应的重点区块不要用这个策略。',
]

const code = `import { defineAsyncComponent, hydrateOnIdle } from 'vue'

const LazyIdle = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  // 浏览器空闲时水合，2000ms 为最晚兜底时间
  hydrate: hydrateOnIdle(2000),
})`
</script>
