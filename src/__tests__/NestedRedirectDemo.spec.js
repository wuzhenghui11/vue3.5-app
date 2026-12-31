import { describe, it, expect, beforeAll } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import Antd from 'ant-design-vue'
import NestedRedirectLayout from '@/views/router-demos/NestedRedirectLayout.vue'
import NestedRedirectOverview from '@/views/router-demos/NestedRedirectOverview.vue'
import NestedRedirectDetail from '@/views/router-demos/NestedRedirectDetail.vue'

/**
 * 用与 src/router/index.js 相同的路由结构创建独立 router，
 * 验证「children + redirect 同时存在时必须配置 component」的规则及运行效果。
 */
function createDemoRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/router/nested-redirect',
        name: 'router-nested-redirect',
        component: NestedRedirectLayout,
        redirect: '/router/nested-redirect/overview',
        children: [
          {
            path: 'overview',
            name: 'router-nested-redirect-overview',
            component: NestedRedirectOverview,
          },
          {
            path: 'detail',
            name: 'router-nested-redirect-detail',
            component: NestedRedirectDetail,
          },
        ],
      },
    ],
  })
}

describe('嵌套路由 + redirect 规则示例', () => {
  beforeAll(() => {
    window.matchMedia = window.matchMedia || (() => ({
      matches: false,
      media: '',
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }))
  })

  it('父路由记录同时包含 component、children 与 redirect', () => {
    const router = createDemoRouter()
    const parent = router.getRoutes().find((record) => record.name === 'router-nested-redirect')

    expect(parent).toBeTruthy()
    expect(parent.components?.default).toBeTruthy()
    expect(parent.redirect).toBe('/router/nested-redirect/overview')
    expect(parent.children.length).toBe(2)
  })

  it('访问父路径会重定向到默认子路由，并挂载父组件与子组件', async () => {
    const router = createDemoRouter()
    await router.push('/router/nested-redirect')
    await router.isReady()

    expect(router.currentRoute.value.fullPath).toBe('/router/nested-redirect/overview')
    expect(router.currentRoute.value.matched.map((record) => record.name)).toEqual([
      'router-nested-redirect',
      'router-nested-redirect-overview',
    ])

    const wrapper = mount(NestedRedirectLayout, {
      global: { plugins: [router, Antd] },
    })
    await flushPromises()

    // 父组件渲染成功，且嵌套 RouterView 内渲染出默认子路由内容
    expect(wrapper.text()).toContain('子路由 · overview（默认子路由）')

    await router.push('/router/nested-redirect/detail')
    await flushPromises()
    expect(wrapper.text()).toContain('子路由 · detail')
  })
})
