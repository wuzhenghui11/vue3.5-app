<template>
  <DemoFrame
    name="media"
    index="04"
    title="媒体查询匹配时激活：hydrateOnMediaQuery"
    tag="hydrateOnMediaQuery('(max-width: 720px)')"
    scenario="只在特定设备形态下才需要的组件，例如移动端专属导航、桌面端悬浮工具条、省电模式下的精简视图。"
    :notes="notes"
    :code="code"
    :hydrated="hydrated"
    :hydrated-at="hydratedAt"
    :note="note"
  >
    <template #status>
      <span class="status-item">
        当前媒体查询匹配：
        <strong data-media-match>{{ matched ? '是' : '否' }}</strong>
      </span>
    </template>

    <template #controls>
      <span class="status-item">
        默认视口下不匹配，组件保持未水合；把窗口宽度缩到 720px 以下，匹配后立即水合（不会再回退）
      </span>
    </template>

    <LazyMedia strategy="hydrateOnMediaQuery" :notify="markHydrated" />
  </DemoFrame>
</template>

<script setup>
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import DemoFrame from '@/components/DemoFrame.vue'
import { hydrateOnMediaQuery } from '@/strategies'
import { useHydrationState } from '@/useHydrationState'

const QUERY = '(max-width: 720px)'

const { hydrated, hydratedAt, note, markHydrated } = useHydrationState()

// 这里额外监听一次 matchMedia，仅用于在界面上展示“条件是否满足”，与懒水合策略本身无关。
const matched = ref(false)
let mql = null
const handleChange = (event) => {
  matched.value = event.matches
}

// hydrateOnMediaQuery：挂载时若已匹配则立刻水合；
// 否则监听 matchMedia 的 change 事件（once），匹配后水合一次。
const LazyMedia = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  hydrate: hydrateOnMediaQuery(QUERY),
})

onMounted(() => {
  mql = window.matchMedia(QUERY)
  matched.value = mql.matches
  mql.addEventListener('change', handleChange)
})

onBeforeUnmount(() => {
  mql?.removeEventListener('change', handleChange)
})

const notes = [
  '水合只发生一次：条件满足后即水合，之后再切回不匹配也不会“反水合”。',
  '媒体查询条件建议与 CSS 断点共用同一份常量，避免样式切换了但水合没跟上。',
  '若条件在首屏就匹配，等同于立即水合，此时应评估是否真的需要这层延迟。',
]

const code = `import { defineAsyncComponent, hydrateOnMediaQuery } from 'vue'

const LazyMedia = defineAsyncComponent({
  loader: () => import('@/components/HydratedPanel.vue'),
  // 首屏匹配立即水合；否则监听 change 事件，匹配后水合一次
  hydrate: hydrateOnMediaQuery('(max-width: 720px)'),
})`
</script>
