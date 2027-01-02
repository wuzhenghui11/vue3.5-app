import { reactive } from 'vue'
import { isNavigationFailure, NavigationFailureType } from 'vue-router'

// ---------------- 演示日志（模块级，离开演示页再回来仍可看到结果） ----------------
export const demoLog = reactive([])
let seed = 0

function pushLog(entry) {
  demoLog.unshift({ id: ++seed, time: new Date().toLocaleTimeString(), ...entry })
}

export function clearDemoLog() {
  demoLog.splice(0)
}

/** 把 router.push() 的返回值翻译成可读文本 */
export function describeNavigationResult(result) {
  if (!result) return '导航成功（push 返回 undefined）'
  if (isNavigationFailure(result, NavigationFailureType.aborted)) {
    return 'NavigationFailure · aborted (8)：守卫中止了导航'
  }
  if (isNavigationFailure(result, NavigationFailureType.cancelled)) {
    return 'NavigationFailure · cancelled (4)：被更新的导航取代'
  }
  if (isNavigationFailure(result, NavigationFailureType.duplicated)) {
    return 'NavigationFailure · duplicated (16)：目标与当前路由完全相同'
  }
  return `未知的 NavigationFailure（type=${result.type}）`
}

/**
 * 注册演示用的全局守卫与错误回调，返回注销函数。
 * 所有场景都通过目标路由的 query.case 区分，避免影响其他页面。
 */
export function setupNavGuardDemo(router) {
  // ---------- 返回值风格的全局前置守卫 ----------
  const removeReturnGuard = router.beforeEach(async (to) => {
    switch (to.query.case) {
      // 场景 1：返回 false → aborted
      case 'abort-false':
        return false
      // 场景 3：抛出错误 → 不属于 NavigationFailure，进入 router.onError，push 的 Promise 被 reject
      case 'throw':
        throw new Error('全局守卫中主动抛出的错误')
      // 场景 4：返回一个新位置 → 重定向，当前导航被放弃，随后发起新导航
      case 'redirect':
        return { path: '/router/nav-guard/about', query: { redirected: '1' } }
      // 场景 5：异步守卫返回被 reject 的 Promise → 与抛错相同，进入 onError
      case 'reject':
        return Promise.reject(new Error('异步守卫返回的 Promise 被 reject'))
      // 辅助场景：模拟耗时守卫，用于制造「被后续导航取消」
      case 'slow':
        await new Promise((resolve) => setTimeout(resolve, 800))
        return true
      default:
        return true
    }
  })

  // ---------- next() 风格的全局前置守卫 ----------
  const removeNextGuard = router.beforeEach((to, from, next) => {
    if (to.query.case === 'abort-next') {
      // 场景 2：next(false) → aborted。调用 next 后不要再 return 值，否则 Vue Router 会告警
      next(false)
      return
    }
    next()
  })

  // ---------- afterEach：成功、aborted、duplicated 都会触发，并带上 failure 参数 ----------
  const removeAfter = router.afterEach((to, from, failure) => {
    pushLog({
      source: 'router.afterEach',
      target: to.fullPath,
      result: failure ? describeNavigationResult(failure) : '导航完成',
    })
  })

  // ---------- 全局错误回调：守卫抛错 / Promise reject / 组件加载失败都会来到这里 ----------
  const removeError = router.onError((error, to) => {
    pushLog({
      source: 'router.onError',
      target: to.fullPath,
      result: `捕获错误：${error.message}`,
    })
  })

  return function teardown() {
    removeReturnGuard()
    removeNextGuard()
    removeAfter()
    removeError()
  }
}
