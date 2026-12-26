import { computed, getCurrentScope, onScopeDispose, ref, shallowRef } from 'vue'

/** 把任意类型的 reject 值规范化为 Error，保证组件总能拿到 error.message */
function normalizeError(error) {
  if (error instanceof Error) return error
  if (typeof error === 'string' && error.trim()) return new Error(error)
  return new Error('异步请求发生未知错误')
}

/**
 * 业务逻辑封装类组合式函数：统一处理异步请求的状态流转。
 *
 * 解决的核心问题：
 * 1. 状态齐全：data / error / loading / status（idle | pending | success | error）自动维护；
 * 2. 竞态防护：用递增的请求序号丢弃过期结果，避免慢请求覆盖新请求的数据；
 * 3. 错误兜底：捕获同步与异步异常，统一写入 error，并支持 refresh 重试；
 * 4. 资源清理：取消在途请求（AbortController + 请求序号），组件卸载时自动中止。
 *
 * @param {(context: { signal?: AbortSignal, attempt: number, args: unknown[] }, ...args: unknown[]) => unknown} fetcher
 *   执行请求的函数。第一个参数是上下文对象（含取消信号），其余参数为 execute() 透传的参数。
 * @param {{
 *   initialData?: unknown,
 *   onSuccess?: (data: unknown) => void,
 *   onError?: (error: Error) => void,
 * }} [options]
 */
export function useAsyncData(fetcher, options = {}) {
  // 参数校验：fetcher 必须是函数，尽早暴露调用错误
  if (typeof fetcher !== 'function') {
    throw new TypeError('[useAsyncData] 第一个参数 fetcher 必须是返回 Promise 的函数')
  }

  const { initialData = null, onSuccess, onError } = options ?? {}

  const data = shallowRef(initialData)
  const error = ref(null)
  const loading = ref(false)
  const hasLoaded = ref(false)

  // 请求序号：每次 execute / cancel 都会递增，只有序号一致的结果才允许写入状态
  let requestSeq = 0
  // 当前在途请求的 AbortController，用于真正中止底层请求（fetch / 定时器等）
  let controller = null
  // 记录最近一次 execute 的参数，供 refresh() 复用
  let lastArgs = []

  const status = computed(() => {
    if (loading.value) return 'pending'
    if (error.value) return 'error'
    return hasLoaded.value ? 'success' : 'idle'
  })

  /**
   * 执行异步请求。无论成败都不会抛出未捕获异常，失败原因统一放在 error 中。
   * @returns {Promise<unknown>} 成功返回请求结果；失败、被取消或被新请求取代时返回 undefined
   */
  async function execute(...args) {
    const currentSeq = ++requestSeq
    // 中止上一次未完成的请求（若环境不支持 AbortController 则仅依靠序号丢弃结果）
    controller?.abort()
    const currentController = typeof AbortController === 'function' ? new AbortController() : null
    controller = currentController
    lastArgs = args

    loading.value = true
    error.value = null

    const context = {
      signal: currentController?.signal,
      attempt: currentSeq,
      args,
    }

    try {
      const result = await fetcher(context, ...args)
      // 过期结果（已取消或已被更新的请求取代）直接丢弃，避免旧数据覆盖新数据
      if (currentSeq !== requestSeq) return undefined

      data.value = result
      hasLoaded.value = true
      onSuccess?.(result)
      return result
    } catch (err) {
      // 被取消或被新请求取代的失败属于预期行为，不应展示给用户
      if (currentSeq !== requestSeq) return undefined

      const normalized = normalizeError(err)
      error.value = normalized
      onError?.(normalized)
      return undefined
    } finally {
      // 只有仍是“最新请求”时才结束 loading，避免旧请求提前关闭新请求的加载态
      if (currentSeq === requestSeq) {
        loading.value = false
        controller = null
      }
    }
  }

  /** 使用上一次的参数重新执行，用于失败重试或手动刷新 */
  function refresh() {
    return execute(...lastArgs)
  }

  /** 取消当前在途请求：序号递增使结果失效，同时通过 AbortSignal 通知底层请求中止 */
  function cancel() {
    if (!loading.value) return
    requestSeq += 1
    controller?.abort()
    controller = null
    loading.value = false
  }

  /** 重置为初始状态；若存在在途请求会一并取消 */
  function reset() {
    cancel()
    data.value = initialData
    error.value = null
    hasLoaded.value = false
  }

  // 组件卸载 / effect 作用域销毁时中止未完成请求，防止卸载后继续更新状态或泄漏连接
  if (getCurrentScope()) {
    onScopeDispose(() => {
      requestSeq += 1
      controller?.abort()
      controller = null
    })
  }

  return { data, error, loading, status, execute, refresh, cancel, reset }
}
