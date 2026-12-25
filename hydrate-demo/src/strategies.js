import {
  hydrateOnIdle,
  hydrateOnInteraction,
  hydrateOnMediaQuery,
  hydrateOnVisible,
} from 'vue'

// 直接复用 Vue 3.5 内置的四种懒水合策略，便于对比官方实现
export { hydrateOnIdle, hydrateOnVisible, hydrateOnInteraction, hydrateOnMediaQuery }

/**
 * 自定义水合策略工厂。
 *
 * Vue 3.5 的策略签名统一为：
 *   (hydrate: () => void, forEach: (cb: (el: Element) => void) => void) => (() => void) | void
 * - 调用 hydrate() 才会真正水合组件
 * - 返回值是可选的清理函数，会在组件卸载或水合完成时执行
 *
 * @param {object} options
 * @param {string} [options.eventName] 监听的自定义事件名
 * @param {(event: Event) => boolean | Promise<boolean>} [options.evaluate] 判定条件，可为异步
 * @param {(event: Event, error?: unknown) => void} [options.onReject] 条件不满足或判定异常时的回调
 */
export function hydrateOnCustom({
  eventName = 'hydrate:custom',
  evaluate = () => true,
  onReject,
} = {}) {
  return (hydrate) => {
    let done = false

    const handler = async (event) => {
      // 一次性水合：激活后立即返回，避免重复触发
      if (done) return

      let allowed = false
      try {
        allowed = await evaluate(event)
      } catch (error) {
        onReject?.(event, error)
        return
      }

      if (!allowed) {
        onReject?.(event)
        return
      }

      done = true
      cleanup()
      hydrate()
    }

    const cleanup = () => window.removeEventListener(eventName, handler)
    window.addEventListener(eventName, handler)

    // 返回清理函数：组件提前卸载时移除监听，防止内存泄漏
    return cleanup
  }
}

/**
 * 生成单条状态日志的小工具，供自定义策略展示拒绝原因。
 */
export function describeDecision(allowed) {
  return allowed ? '条件满足，触发水合' : '条件不满足，保持 SSR 静态状态'
}
