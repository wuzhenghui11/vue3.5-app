import { describe, it, expect, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { createRouter, createMemoryHistory, isNavigationFailure, NavigationFailureType } from 'vue-router'
import {
  setupNavGuardDemo,
  runCancelledNavigationDemo,
  demoLog,
  clearDemoLog,
  NAV_GUARD_DEMO_PATH,
} from '@/router/navGuardDemo'

const Page = { template: '<div>page</div>' }
const routes = [
  { path: '/', component: Page },
  {
    path: '/router/nav-guard',
    component: Page,
    children: [],
  },
  { path: '/router/nav-guard/about', component: Page },
  { path: '/router/nav-guard/protected', component: Page },
]

async function createDemoRouter(options) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  setupNavGuardDemo(router, options)
  await router.push('/')
  await router.isReady()
  return router
}

beforeEach(() => {
  clearDemoLog()
})

describe('导航守卫 demo：各类 navigation failures', () => {
  it('全局守卫返回 false → aborted', async () => {
    const router = await createDemoRouter()
    const failure = await router.push({ path: '/router/nav-guard/about', query: { case: 'abort-false' } })
    expect(isNavigationFailure(failure, NavigationFailureType.aborted)).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('全局守卫调用 next(false) → aborted', async () => {
    const router = await createDemoRouter()
    const failure = await router.push({ path: '/router/nav-guard/about', query: { case: 'abort-next' } })
    expect(isNavigationFailure(failure, NavigationFailureType.aborted)).toBe(true)
  })

  it('守卫抛错 → push reject 且触发 onError', async () => {
    const router = await createDemoRouter()
    await expect(
      router.push({ path: '/router/nav-guard/about', query: { case: 'throw' } }),
    ).rejects.toThrow('全局守卫中主动抛出的错误')
    expect(demoLog.some((l) => l.source === 'router.onError' && l.result.includes('主动抛出'))).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('守卫重定向 → 导航到新位置', async () => {
    const router = await createDemoRouter()
    const result = await router.push({ path: '/router/nav-guard/about', query: { case: 'redirect' } })
    expect(result).toBeUndefined()
    expect(router.currentRoute.value.fullPath).toBe('/router/nav-guard/about?redirected=1')
  })

  it('异步守卫 reject → push reject 且触发 onError', async () => {
    const router = await createDemoRouter()
    await expect(
      router.push({ path: '/router/nav-guard/about', query: { case: 'reject' } }),
    ).rejects.toThrow('被 reject')
  })

  it('被更新导航取消 → cancelled', async () => {
    const router = await createDemoRouter({ slowDelay: 30 })
    const first = router.push({ path: '/router/nav-guard/about', query: { case: 'slow' } })
    await router.push('/router/nav-guard')
    const failure = await first
    expect(isNavigationFailure(failure, NavigationFailureType.cancelled)).toBe(true)
  })

  // ---------------- 修复后的取消场景验证 ----------------
  it('取消演示会让慢导航 resolve 为 cancelled，同时停留在演示页', async () => {
    const router = await createDemoRouter({ slowDelay: 30 })

    const { firstResult, secondResult } = await runCancelledNavigationDemo(router)

    expect(isNavigationFailure(firstResult, NavigationFailureType.cancelled)).toBe(true)
    expect(secondResult).toBeUndefined()
    // 修复点：第二次导航仍指向演示页，日志面板不会被卸载
    expect(router.currentRoute.value.path).toBe(NAV_GUARD_DEMO_PATH)
    expect(router.currentRoute.value.query.cancelled).toBe('1')
    expect(demoLog.some((entry) => entry.result.includes('cancelled (4)'))).toBe(true)
  })

  it('连续触发导航更新：每一组旧导航都被取消，页面保持可继续操作', async () => {
    const router = await createDemoRouter({ slowDelay: 30 })

    for (let round = 0; round < 2; round += 1) {
      const { firstResult, secondResult } = await runCancelledNavigationDemo(router)

      expect(isNavigationFailure(firstResult, NavigationFailureType.cancelled)).toBe(true)
      expect(secondResult).toBeUndefined()
      expect(router.currentRoute.value.path).toBe(NAV_GUARD_DEMO_PATH)
    }
  })

  it('快速触发导航取消：同一 tick 内发起新导航也能取消在途导航', async () => {
    const router = await createDemoRouter({ slowDelay: 30 })

    const first = router.push({
      path: NAV_GUARD_DEMO_PATH,
      query: { case: 'slow', attempt: 'fast' },
    })
    const second = router.push({
      path: NAV_GUARD_DEMO_PATH,
      query: { cancelled: 'fast' },
    })

    const [firstResult, secondResult] = await Promise.all([first, second])
    expect(isNavigationFailure(firstResult, NavigationFailureType.cancelled)).toBe(true)
    expect(secondResult).toBeUndefined()
    expect(router.currentRoute.value.query.cancelled).toBe('fast')
  })

  it('多步骤导航：取消在途导航后仍能继续完成后续导航', async () => {
    const router = await createDemoRouter({ slowDelay: 30 })

    // 第一步：发起一个会被取消的慢导航
    const slow = router.push({ path: '/router/nav-guard/about', query: { case: 'slow' } })
    await nextTick()

    // 第二步：发起新导航，取消上一步
    await router.push({ path: NAV_GUARD_DEMO_PATH, query: { step: 'cancel' } })
    expect(isNavigationFailure(await slow, NavigationFailureType.cancelled)).toBe(true)
    expect(router.currentRoute.value.path).toBe(NAV_GUARD_DEMO_PATH)

    // 第三步：继续正常导航，说明取消没有污染后续导航状态
    const finalResult = await router.push('/router/nav-guard/about')
    expect(finalResult).toBeUndefined()
    expect(router.currentRoute.value.fullPath).toBe('/router/nav-guard/about')
  })

  it('重复导航 → duplicated', async () => {
    const router = await createDemoRouter()
    const failure = await router.push('/')
    expect(isNavigationFailure(failure, NavigationFailureType.duplicated)).toBe(true)
  })
})
