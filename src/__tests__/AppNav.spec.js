import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import Antd from 'ant-design-vue'
import App from '../App.vue'
import router from '../router'

const OPEN_KEYS_KEY = 'vue-app:menu-open-keys'

/** jsdom 未实现 matchMedia，antd 部分响应式能力依赖它 */
beforeAll(() => {
  vi.stubGlobal('matchMedia', (query) => ({
    matches: false,
    media: query,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }))
  window.matchMedia = globalThis.matchMedia
})

/** 当前 Node / jsdom 环境下没有可用的 localStorage，注入内存实现 */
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
      plugins: [Antd, router, createPinia()],
    },
  })

  await flushPromises()
  return wrapper
}

function uniqueHrefs(wrapper) {
  return [...new Set(wrapper.findAll('.ant-menu-item a').map((a) => a.attributes('href')))]
}

function findSubMenu(wrapper, text) {
  return wrapper
    .findAll('.ant-menu-submenu')
    .find((sub) => sub.find('.ant-menu-submenu-title').text().includes(text))
}

function readStoredOpenKeys() {
  const raw = localStorage.getItem(OPEN_KEYS_KEY)
  return raw ? JSON.parse(raw) : null
}

beforeEach(() => {
  // matchMedia 在 jsdom 中缺失，且每个用例前都确保存在
  vi.stubGlobal('matchMedia', (query) => ({
    matches: false,
    media: query,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }))
  window.matchMedia = globalThis.matchMedia

  vi.stubGlobal('localStorage', createStorage())
})

describe('App 导航菜单（Ant Design 版）', () => {
  it('自动收集路由并过滤隐藏路由 / 404 路由', async () => {
    const wrapper = await mountApp()
    const hrefs = uniqueHrefs(wrapper)

    expect(hrefs).toContain('/')
    expect(hrefs).toContain('/computed/basic')
    expect(hrefs).toContain('/event/key-aliases')

    expect(hrefs).not.toContain('/hidden-demo')
    expect(hrefs.some((href) => href.includes('pathMatch'))).toBe(false)
  })

  it('按路径层级生成 a-sub-menu 嵌套菜单', async () => {
    const wrapper = await mountApp()
    const computedMenu = findSubMenu(wrapper, 'Computed 总览')

    expect(computedMenu).toBeTruthy()

    const childHrefs = computedMenu
      .findAll('.ant-menu-item a')
      .map((a) => a.attributes('href'))

    expect(childHrefs).toContain('/computed/basic')
    expect(childHrefs).toContain('/computed/writable')
    expect(childHrefs).toContain('/computed/list')
  })

  it('逐个点击菜单项都能切换路由并高亮', async () => {
    const wrapper = await mountApp()
    const hrefs = uniqueHrefs(wrapper)

    expect(hrefs.length).toBeGreaterThan(1)

    for (const href of hrefs) {
      const link = wrapper
        .findAll('.ant-menu-item a')
        .find((item) => item.attributes('href') === href)

      expect(link, `找不到菜单项 ${href}`).toBeTruthy()

      await link.trigger('click')

      await vi.waitFor(
        () => {
          expect(router.currentRoute.value.path, `点击 ${href} 后路由不正确`).toBe(href)

          const selectedHrefs = wrapper
            .findAll('.ant-menu-item-selected a')
            .map((item) => item.attributes('href'))

          expect(selectedHrefs, `点击 ${href} 后高亮不正确`).toContain(href)
        },
        { timeout: 3000 },
      )
    }
  })

  it('分组菜单默认展开，点击标题可折叠 / 展开并记忆', async () => {
    const wrapper = await mountApp()
    const computedMenu = findSubMenu(wrapper, 'Computed 总览')

    // 默认展开
    expect(computedMenu.classes()).toContain('ant-menu-submenu-open')
    expect(readStoredOpenKeys()).toContain('/computed')

    // 折叠
    await computedMenu.find('.ant-menu-submenu-title').trigger('click')
    expect(computedMenu.classes()).not.toContain('ant-menu-submenu-open')
    expect(readStoredOpenKeys()).not.toContain('/computed')

    // 重新挂载后保持折叠（记忆）
    wrapper.unmount()
    const wrapper2 = await mountApp()
    expect(findSubMenu(wrapper2, 'Computed 总览').classes()).not.toContain(
      'ant-menu-submenu-open',
    )

    // 再次展开
    await findSubMenu(wrapper2, 'Computed 总览').find('.ant-menu-submenu-title').trigger('click')
    expect(readStoredOpenKeys()).toContain('/computed')
  })

  it('没有对应页面的分组（如 Event）点击标题只折叠、不跳转', async () => {
    const wrapper = await mountApp()
    const eventMenu = findSubMenu(wrapper, 'Event')

    expect(eventMenu).toBeTruthy()

    await eventMenu.find('.ant-menu-submenu-title').trigger('click')

    expect(eventMenu.classes()).not.toContain('ant-menu-submenu-open')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('侧栏可通过顶部按钮收起 / 展开（响应式）', async () => {
    const wrapper = await mountApp()
    const sider = wrapper.find('.app-sider')
    const trigger = wrapper.find('button.app-trigger')

    expect(trigger.exists()).toBe(true)
    expect(sider.classes()).not.toContain('ant-layout-sider-collapsed')
    // 展开时内容区需要为固定侧栏让出宽度
    expect(wrapper.find('.app-main').classes()).not.toContain('is-collapsed')

    await trigger.trigger('click')
    expect(sider.classes()).toContain('ant-layout-sider-collapsed')
    expect(wrapper.find('.app-main').classes()).toContain('is-collapsed')

    await trigger.trigger('click')
    expect(sider.classes()).not.toContain('ant-layout-sider-collapsed')
    expect(wrapper.find('.app-main').classes()).not.toContain('is-collapsed')
  })
})
