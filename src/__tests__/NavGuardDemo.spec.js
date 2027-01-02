import { describe, it, expect, beforeEach } from 'vitest'
import { createRouter, createMemoryHistory, isNavigationFailure, NavigationFailureType } from 'vue-router'
import { setupNavGuardDemo, demoLog, clearDemoLog } from '@/router/navGuardDemo'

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

async function createDemoRouter() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  setupNavGuardDemo(router)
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
    const router = await createDemoRouter()
    const first = router.push({ path: '/router/nav-guard/about', query: { case: 'slow' } })
    await router.push('/router/nav-guard')
    const failure = await first
    expect(isNavigationFailure(failure, NavigationFailureType.cancelled)).toBe(true)
  })

  it('重复导航 → duplicated', async () => {
    const router = await createDemoRouter()
    const failure = await router.push('/')
    expect(isNavigationFailure(failure, NavigationFailureType.duplicated)).toBe(true)
  })
})
