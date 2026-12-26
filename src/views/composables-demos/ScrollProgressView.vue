<template>
  <div class="demo">
    <a-typography-title :level="3">
      Demo · 组合式函数：副作用处理 useScrollProgress
    </a-typography-title>

    <a-typography-paragraph>
      场景类型：<b>副作用处理类</b>。<code>useScrollProgress</code> 把「监听滚动 → 计算进度 → 卸载清理」
      封装成一个组合式函数：使用 <code>watchEffect</code> 自动追踪 <code>target</code> /
      <code>enabled</code>，并通过 <code>onCleanup</code> 在停用、切换目标或组件卸载时移除监听。
    </a-typography-paragraph>

    <a-card title="① 实时效果：滚动容器进度跟踪" size="small" class="block" data-scroll-demo>
      <div class="toolbar">
        <a-switch
          v-model:checked="enabled"
          checked-children="监听中"
          un-checked-children="已暂停"
          data-scroll-enabled
        />
        <a-button size="small" data-scroll-middle @click="scrollTo(0.5)">滚动到中部</a-button>
        <a-button size="small" data-scroll-bottom @click="scrollTo(1)">滚动到底部</a-button>
        <a-button size="small" data-scroll-top @click="scrollTo(0)">回到顶部</a-button>
      </div>

      <div class="progress-row">
        <a-progress :percent="percent" :show-info="false" class="progress-bar" />
        <span class="percent-text" data-scroll-percent>{{ percent }}%</span>
        <a-tag :color="isAtTop ? 'blue' : 'default'" data-scroll-top-tag>顶部</a-tag>
        <a-tag :color="isAtBottom ? 'green' : 'default'" data-scroll-bottom-tag>底部</a-tag>
      </div>

      <div ref="containerRef" class="scroll-box" data-scroll-box>
        <div v-for="index in 40" :key="index" class="scroll-row">
          第 {{ index }} 条内容 · 滚动此区域观察顶部进度条
        </div>
      </div>

      <p class="hint">
        拖动滚动条或点击按钮：百分比与「顶部 / 底部」标签实时更新。关闭开关后副作用被清理，
        进度归零；再次开启会重新绑定滚动监听。
      </p>
    </a-card>

    <a-card title="② 组合式函数核心实现" size="small" class="block">
      <pre class="code-block">{{ coreCode }}</pre>
    </a-card>

    <a-card title="③ 组件内调用示例" size="small" class="block">
      <pre class="code-block">{{ usageCode }}</pre>
    </a-card>

    <a-card title="④ 功能说明、适用场景与注意事项" size="small" class="block">
      <ul class="notes">
        <li>
          <b>功能边界：</b>只负责滚动进度的计算与生命周期清理，不关心进度条如何展示、是否吸顶等 UI 细节。
        </li>
        <li>
          <b>适用场景：</b>阅读进度条、回到顶部按钮、滚动吸顶导航、图片懒加载占位进度等副作用逻辑。
        </li>
        <li>
          <b>性能优化：</b>监听使用 <code>passive: true</code> 不阻塞滚动；scroll 回调通过
          <code>requestAnimationFrame</code> 合并为每帧最多一次计算。
        </li>
        <li>
          <b>资源清理：</b>所有监听与未执行的动画帧都在 <code>onCleanup</code> 中释放，组件卸载后不会
          继续运行；<code>target</code> / <code>enabled</code> 变化时也会先清理旧监听。
        </li>
        <li>
          <b>边界处理：</b>容器内容不足一屏时进度返回 0（避免 0 / 0 = NaN）；传入非 DOM 元素会打印
          <code>console.warn</code> 并降级监听 window；SSR 环境直接跳过不报错。
        </li>
      </ul>
    </a-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useScrollProgress } from '@/composables/useScrollProgress'

const containerRef = ref(null)
const enabled = ref(true)

// 传入模板 ref 和响应式开关：ref 挂载后 watchEffect 会自动绑定容器，关闭开关时自动清理
const { progress, isAtTop, isAtBottom } = useScrollProgress(containerRef, { enabled })

const percent = computed(() => Math.round(progress.value * 100))

function scrollTo(ratio) {
  const el = containerRef.value
  if (!el) return
  const max = el.scrollHeight - el.clientHeight
  el.scrollTo({ top: Math.round(max * ratio), behavior: 'smooth' })
}

const coreCode = `import { computed, ref, toValue, watchEffect } from 'vue'

export function useScrollProgress(target, options = {}) {
  const { enabled = true } = options ?? {}
  const progress = ref(0)

  // watchEffect 自动追踪 enabled / target：任意一个变化都会先执行上一次的 onCleanup
  watchEffect((onCleanup) => {
    if (!toValue(enabled)) {
      progress.value = 0
      return
    }
    if (typeof window === 'undefined') return

    const el = toValue(target)
    if (el != null && !(el instanceof HTMLElement)) {
      console.warn('[useScrollProgress] target 必须是 HTMLElement 或其 ref，已降级为监听 window 滚动')
    }
    const container = el instanceof HTMLElement ? el : window
    const isElement = container !== window

    const measure = () => {
      const max = isElement
        ? container.scrollHeight - container.clientHeight
        : document.documentElement.scrollHeight - window.innerHeight
      const offset = isElement ? container.scrollTop : window.scrollY
      progress.value = max <= 0 ? 0 : Math.min(1, Math.max(0, offset / max))
    }

    // 用 requestAnimationFrame 把同一帧内的多次 scroll 合并为一次测量
    let frameId = null
    const onScroll = () => {
      if (frameId !== null) return
      frameId = requestAnimationFrame(() => {
        frameId = null
        measure()
      })
    }

    container.addEventListener('scroll', onScroll, { passive: true })
    measure()

    // 组件卸载 / 开关关闭 / 目标变更时自动执行清理
    onCleanup(() => {
      container.removeEventListener('scroll', onScroll)
      if (frameId !== null) cancelAnimationFrame(frameId)
    })
  })

  return {
    progress,
    isAtTop: computed(() => progress.value <= 0),
    isAtBottom: computed(() => progress.value >= 1),
  }
}`

const usageCode = `<script setup>
import { computed, ref } from 'vue'
import { useScrollProgress } from '@/composables/useScrollProgress'

const containerRef = ref(null)
const enabled = ref(true)

// ref 挂载后自动绑定；关闭开关时自动移除监听并清理 rAF
const { progress, isAtTop, isAtBottom } = useScrollProgress(containerRef, { enabled })

const percent = computed(() => Math.round(progress.value * 100))

function scrollTo(ratio) {
  const el = containerRef.value
  if (!el) return
  el.scrollTo({ top: (el.scrollHeight - el.clientHeight) * ratio, behavior: 'smooth' })
}
${'<'}/script>

<template>
  <a-switch v-model:checked="enabled" />
  <a-progress :percent="percent" />
  <span>{{ percent }}%</span>
  <a-tag :color="isAtTop ? 'blue' : 'default'">顶部</a-tag>
  <a-tag :color="isAtBottom ? 'green' : 'default'">底部</a-tag>

  <div ref="containerRef" class="scroll-box">
    <div v-for="index in 40" :key="index">第 {{ index }} 条内容</div>
  </div>
</template>`
</script>

<style lang="less" scoped>
.demo {
  max-width: 980px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  margin-bottom: 14px;
}

.progress-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
}

.progress-bar {
  flex: 1 1 240px;
  min-width: 180px;
}

.percent-text {
  min-width: 46px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.scroll-box {
  height: 260px;
  overflow-y: auto;
  border: 1px solid @demo-border;
  border-radius: @radius-md;
}

.scroll-row {
  padding: 10px 14px;
  font-size: 13px;
  border-bottom: 1px solid @color-border-light;
}

.scroll-row:last-child {
  border-bottom: 0;
}

.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: @color-text-secondary;
}

.code-block {
  padding: 12px 14px;
  margin: 0;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.75;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.notes {
  padding-left: 18px;
  margin: 0;
  line-height: 1.8;
}

.notes li + li {
  margin-top: 6px;
}
</style>
