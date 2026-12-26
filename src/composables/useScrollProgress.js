import { computed, ref, toValue, watchEffect } from 'vue'

const clamp = (value) => Math.min(1, Math.max(0, value))

/**
 * 副作用处理类组合式函数：跟踪滚动容器（或页面窗口）的滚动进度。
 *
 * 生命周期管理完全交给 watchEffect + onCleanup：
 * - 组件卸载时自动移除 scroll 监听并取消未执行的动画帧，无需手动清理；
 * - target / enabled 变化时会先清理旧监听，再绑定新目标，不会叠加监听；
 * - scroll 回调通过 requestAnimationFrame 合并，同一帧内多次触发只测量一次。
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} [target]
 *   可滚动的元素或其 ref / getter；不传或传入空值则监听 window 滚动。
 * @param {{ enabled?: import('vue').MaybeRefOrGetter<boolean> }} [options]
 *   enabled 为 false 时暂停监听并把进度归零。
 */
export function useScrollProgress(target, options = {}) {
  const { enabled = true } = options ?? {}

  // 滚动比例：0 表示顶部，1 表示底部，展示层按需转换成百分比
  const progress = ref(0)
  const isAtTop = computed(() => progress.value <= 0)
  const isAtBottom = computed(() => progress.value >= 1)

  watchEffect((onCleanup) => {
    // 读取 enabled / target 都会被收集为响应式依赖：
    // 任意一个变化时，Vue 会先执行上一次注册的 onCleanup，再重新运行本副作用
    const isEnabled = toValue(enabled)
    if (!isEnabled) {
      progress.value = 0
      return
    }

    // SSR 环境没有 window / DOM，直接跳过，保证服务端渲染不报错
    if (typeof window === 'undefined') return

    const el = toValue(target)
    if (el != null && !(el instanceof HTMLElement)) {
      // 边界保护：传入非 DOM 元素时提示开发者，并降级为监听 window 滚动
      console.warn('[useScrollProgress] target 必须是 HTMLElement 或其 ref，已降级为监听 window 滚动')
    }
    const container = el instanceof HTMLElement ? el : window
    const isElement = container !== window

    const measure = () => {
      if (isElement) {
        const max = container.scrollHeight - container.clientHeight
        // 没有可滚动距离（内容比容器矮）时视为顶部，避免出现 0 / 0 = NaN
        progress.value = max <= 0 ? 0 : clamp(container.scrollTop / max)
        return
      }
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      progress.value = max <= 0 ? 0 : clamp(window.scrollY / max)
    }

    // 浏览器原生 requestAnimationFrame 每帧最多执行一次，用来做高频 scroll 的节流
    const supportsRaf = typeof requestAnimationFrame === 'function'
    let frameId = null
    const onScroll = () => {
      if (!supportsRaf) {
        measure()
        return
      }
      if (frameId !== null) return // 本帧已经调度过测量，直接跳过
      frameId = requestAnimationFrame(() => {
        frameId = null
        measure()
      })
    }

    // passive: true 表示回调不会调用 preventDefault，浏览器无需等待 JS 即可继续滚动
    container.addEventListener('scroll', onScroll, { passive: true })
    measure() // 立即同步一次初始进度，避免首次滚动前一直显示 0

    // 清理函数：停用、切换目标或组件卸载时由 Vue 自动调用
    onCleanup(() => {
      container.removeEventListener('scroll', onScroll)
      if (supportsRaf && frameId !== null) cancelAnimationFrame(frameId)
      frameId = null
    })
  })

  return { progress, isAtTop, isAtBottom }
}
