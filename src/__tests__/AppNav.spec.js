import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

const COLLAPSE_KEY = 'vue-app:menu-collapsed'

/** 当前 Node / jsdom 环境下没有可用的 localStorage，这里注入一个内存实现 */
function createStorage() {
  let store = {}
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value)
    },
    removeItem: (key) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
    key: (index) => Object.keys(store)[index] ?? null,
    get length() {
      return Object.keys(store).length
    },
  }
}

async function mountApp() {
  await router.push('/')
  await router.isReady()

  const wrapper = mount(App, {
    global: {
      plugins: [router, createPinia()],
    },
  })

  await flushPromises()
  return wrapper
}

function menuHrefs(wrapper) {
  return wrapper.findAll('a.menu-link').map((link) => link.attributes('href'))
}

function findNode(wrapper, path) {
  return wrapper.find(`li.menu-node[data-path="${path}"]`)
}

function readStoredCollapsed() {
  const raw = localStorage.getItem(COLLAPSE_KEY)
  return raw ? JSON.parse(raw) : null
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App 导航菜单', () => {
  it('自动收集路由，并过滤隐藏路由和 404 路由', async () => {
    const wrapper = await mountApp()
    const hrefs = menuHrefs(wrapper)

    // 至少包含首页和若干业务路由
    expect(hrefs.length).toBeGreaterThan(0)
    expect(hrefs).toContain('/')
    expect(hrefs).toContain('/computed/basic')
    expect(hrefs).toContain('/event/key-aliases')

    // 隐藏路由 / 404 通配路由不应出现在菜单里
    expect(hrefs).not.toContain('/hidden-demo')
    expect(hrefs.some((href) => href.includes('pathMatch'))).toBe(false)
  })

  it('按路径层级生成嵌套的多级菜单', async () => {
    const wrapper = await mountApp()

    const computedItem = wrapper
      .findAll('li.menu-node')
      .find(
        (li) =>
          li.find('a.menu-link').exists() &&
          li.find('a.menu-link').attributes('href') === '/computed',
      )

    expect(computedItem).toBeTruthy()

    const childHrefs = computedItem
      .findAll('ul.menu-level a.menu-link')
      .map((link) => link.attributes('href'))

    expect(childHrefs).toContain('/computed/basic')
    expect(childHrefs).toContain('/computed/writable')
    expect(childHrefs).toContain('/computed/list')
  })

  it('逐个点击菜单项都能切换路由并正确高亮', async () => {
    const wrapper = await mountApp()
    const hrefs = menuHrefs(wrapper)

    expect(hrefs.length).toBeGreaterThan(1)

    for (const href of hrefs) {
      const link = wrapper
        .findAll('a.menu-link')
        .find((item) => item.attributes('href') === href)

      expect(link, `找不到菜单项 ${href}`).toBeTruthy()

      await link.trigger('click')

      // 懒加载路由的组件是异步加载的，用 waitFor 等待导航与渲染完成
      await vi.waitFor(
        () => {
          expect(router.currentRoute.value.path, `点击 ${href} 后路由不正确`).toBe(href)

          const activeHrefs = wrapper
            .findAll('a.menu-link.active')
            .map((item) => item.attributes('href'))

          expect(activeHrefs, `点击 ${href} 后高亮不正确`).toContain(href)
        },
        { timeout: 3000 },
      )
    }
  })

  it('父级菜单默认展开，点击触发器可以折叠 / 展开', async () => {
    const wrapper = await mountApp()
    const node = findNode(wrapper, '/computed')

    expect(node.exists()).toBe(true)

    const collapse = node.find('.menu-collapse')
    const caret = node.find('.menu-caret')

    // 默认展开
    expect(collapse.classes()).not.toContain('collapsed')
    expect(caret.attributes('aria-expanded')).toBe('true')

    // 折叠
    await caret.trigger('click')
    expect(collapse.classes()).toContain('collapsed')
    expect(caret.attributes('aria-expanded')).toBe('false')

    // 折叠操作不应触发路由跳转
    expect(router.currentRoute.value.path).toBe('/')

    // 再次展开
    await caret.trigger('click')
    expect(collapse.classes()).not.toContain('collapsed')
    expect(caret.attributes('aria-expanded')).toBe('true')
  })

  it('没有对应页面的分组（如 /event）点击标题即可折叠', async () => {
    const wrapper = await mountApp()
    const node = findNode(wrapper, '/event')

    expect(node.exists()).toBe(true)

    const header = node.find('button.menu-group-toggle')
    expect(header.exists()).toBe(true)

    await header.trigger('click')

    expect(node.find('.menu-collapse').classes()).toContain('collapsed')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('折叠状态写入 localStorage，并在重新挂载后恢复', async () => {
    const wrapper = await mountApp()

    await findNode(wrapper, '/computed').find('.menu-caret').trigger('click')

    expect(readStoredCollapsed()).toContain('/computed')

    // 模拟刷新：卸载后重新挂载
    wrapper.unmount()

    const wrapper2 = await mountApp()
    const node = findNode(wrapper2, '/computed')

    expect(node.find('.menu-collapse').classes()).toContain('collapsed')
    expect(node.find('.menu-caret').attributes('aria-expanded')).toBe('false')

    // 展开后同步更新本地记录
    await node.find('.menu-caret').trigger('click')
    expect(readStoredCollapsed()).not.toContain('/computed')
  })

  it('窄屏下侧边栏可通过开关按钮开合，切换路由后自动收起', async () => {
    const wrapper = await mountApp()
    const toggle = wrapper.find('button.app-menu-toggle')
    const sidebar = wrapper.find('aside.app-sidebar')

    expect(toggle.exists()).toBe(true)
    expect(sidebar.classes()).not.toContain('open')

    await toggle.trigger('click')
    expect(sidebar.classes()).toContain('open')

    // 点击菜单项跳转后，抽屉自动收起
    const aboutLink = wrapper
      .findAll('a.menu-link')
      .find((link) => link.attributes('href') === '/about')

    await aboutLink.trigger('click')

    await vi.waitFor(
      () => {
        expect(router.currentRoute.value.path).toBe('/about')
        expect(wrapper.find('aside.app-sidebar').classes()).not.toContain('open')
      },
      { timeout: 3000 },
    )
  })
})
