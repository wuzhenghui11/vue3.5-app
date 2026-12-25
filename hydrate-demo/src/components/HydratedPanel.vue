<template>
  <section class="panel" data-ssr-panel :data-strategy="strategy">
    <div class="panel-head">
      <span class="chip chip--ssr">SSR 已输出 HTML</span>
      <span
        class="chip"
        :class="hydrated ? 'chip--done' : 'chip--pending'"
        data-hydration-status
      >
        {{ hydrated ? '已水合 · 可交互' : '未水合 · 静态 HTML' }}
      </span>
    </div>

    <h3 class="panel-title">HydratedPanel · {{ strategy }}</h3>
    <p class="panel-desc" data-panel-desc>
      {{
        hydrated
          ? '事件监听已绑定，下面的按钮点击会生效。'
          : '这段 HTML 由服务端渲染，事件监听还没绑定，此时点击按钮不会有任何反应。'
      }}
    </p>

    <div class="panel-row">
      <button type="button" class="counter" data-counter @click="increment">
        点击计数：{{ count }}
      </button>
      <span class="panel-time" data-panel-time>
        {{ hydrated ? `水合时间：${hydratedAt}` : '水合时间：等待触发' }}
      </span>
    </div>

    <p class="panel-last" data-panel-last>
      最近一次点击：{{ lastClickAt || '暂无（水合前点击不会记录）' }}
    </p>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'

const props = defineProps({
  // 当前组件使用的懒水合策略名称，仅用于展示
  strategy: { type: String, default: 'unknown' },
  // 水合完成回调：让外层演示卡片同步展示状态
  notify: { type: Function, default: null },
})

const count = ref(0)
const hydrated = ref(false)
const hydratedAt = ref('')
const lastClickAt = ref('')

// SSR 阶段不会执行 onMounted，所以服务端输出的是“未水合”的静态文案；
// 浏览器完成水合后该钩子触发，界面切换为可交互状态。
onMounted(() => {
  hydrated.value = true
  hydratedAt.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  props.notify?.({ strategy: props.strategy, at: hydratedAt.value })
})

function increment() {
  count.value += 1
  lastClickAt.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
}
</script>
