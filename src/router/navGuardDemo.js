import { nextTick, reactive } from 'vue'
import { isNavigationFailure, NavigationFailureType } from 'vue-router'

/** 导航守卫演示页的路径：慢导航与取消导航都以它为目标，保证演示页不卸载 */
export const NAV_GUARD_DEMO_PATH = '/router/nav-guard'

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
 * 演示「导航被更新的导航取消」的完整流程。
 *
 * 关键修复：第二次导航的目标仍然是演示页本身（只更新 query），
 * 因此演示页不会卸载，日志面板可以持续显示结果。
 * 取消语义与跳转到其他路由完全一致：后发起的导航会把 pendingLocation
 * 指向新目标，旧导航在守卫结束后检测到目标不匹配，从而返回 cancelled。
 *
 * @returns {Promise<{
 *   firstTarget: object, secondTarget: object,
 *   firstResult: unknown, secondResult: unknown,
 * }>}
 */
export async function runCancelledNavigationDemo(router) {
  const attempt = String(Date.now())

  const firstTarget = {
    path: NAV_GUARD_DEMO_PATH,
    query: { case: 'slow', attempt },
  }
  const secondTarget = {
    path: NAV_GUARD_DEMO_PATH,
    query: { cancelled: '1', attempt },
  }

  // 第一次导航：命中全局守卫的 slow 分支，守卫会等待 800ms
  const firstPromise = router.push(firstTarget)

  // 等待一个 tick，确保慢导航已经真正进入守卫，
  // 避免两次 push 发生在同一 tick 时看不到“在途导航被取消”的过程
  await nextTick()

  // 第二次导航：更新 pendingLocation，第一次导航随后会被判定为 cancelled
  const secondPromise = router.push(secondTarget)

  const [firstResult, secondResult] = await Promise.all([firstPromise, secondPromise])
  return { firstTarget, secondTarget, firstResult, secondResult }
}

/**
 * 注册演示用的全局守卫与错误回调，返回注销函数。
 * 所有场景都通过目标路由的 query.case 区分，避免影响其他页面。
 *
 * @param {import('vue-router').Router} router
 * @param {{ slowDelay?: number }} [options]
 *   slowDelay：慢导航守卫的等待时长，默认 800ms；测试中可调小以加快执行。
 */
export function setupNavGuardDemo(router, options = {}) {
  const { slowDelay = 800 } = options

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
        await new Promise((resolve) => setTimeout(resolve, slowDelay))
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
