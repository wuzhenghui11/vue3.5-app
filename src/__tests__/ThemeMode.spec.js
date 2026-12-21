import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import Antd from 'ant-design-vue'
import App from '@/App.vue'
import router from '@/router'

const THEME_KEY = 'vue-app:theme-mode'

beforeAll(() => {
  // jsdom 未实现 matchMedia，antd 部分响应式组件依赖它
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

function createStorage(initial = {}) {
  let store = { ...initial }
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

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage())
  document.body.classList.remove('theme-dark', 'theme-warm')
  document.documentElement.classList.remove('theme-transition')
})

afterEach(() => {
  vi.useRealTimers()
})

async function mountApp(path = '/') {
  await router.push(path)
  await router.isReady()

  const wrapper = mount(App, {
    global: {
      plugins: [Antd, router, createPinia()],
    },
  })

  await flushPromises()
  return wrapper
}

function themeButton(wrapper) {
  return wrapper.find('.theme-toggle')
}

describe('夜间模式', () => {
  it('默认使用日间模式，切换控件可访问', async () => {
    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(themeButton(wrapper).exists()).toBe(true)
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('false')
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到夜间模式')
  })

  it('点击后切换到夜间模式，并写入本地存储与过渡类', async () => {
    const wrapper = await mountApp()

    await themeButton(wrapper).trigger('click')

    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('true')
    // 三主题循环：夜间之后是暖阳
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到暖阳主题')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('theme-transition')).toBe(true)
  })

  it('过渡类在 400ms 后自动移除', async () => {
    const wrapper = await mountApp()

    vi.useFakeTimers()
    await themeButton(wrapper).trigger('click')

    expect(document.documentElement.classList.contains('theme-transition')).toBe(true)

    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()

    expect(document.documentElement.classList.contains('theme-transition')).toBe(false)
    // 主题状态本身不受动画清理影响
    expect(document.body.classList.contains('theme-dark')).toBe(true)
  })

  it('刷新后自动恢复上次选择的夜间模式', async () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_KEY]: 'dark' }))

    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('true')
  })

  it('切换后多个页面均保持夜间模式', async () => {
    const wrapper = await mountApp()
    await themeButton(wrapper).trigger('click')

    for (const path of ['/computed/basic', '/form/complex', '/list/keyed']) {
      await router.push(path)
      await flushPromises()

      expect(document.body.classList.contains('theme-dark')).toBe(true)
      expect(wrapper.find('.app-content').exists()).toBe(true)
      expect(wrapper.find('.app-content').text().length).toBeGreaterThan(0)
    }
  })
})

describe('暖阳主题', () => {
  it('连点两次进入暖阳主题，且不残留夜间样式', async () => {
    const wrapper = await mountApp()
    const button = themeButton(wrapper)

    await button.trigger('click') // 日间 → 夜间
    await button.trigger('click') // 夜间 → 暖阳

    expect(document.body.classList.contains('theme-warm')).toBe(true)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(button.attributes('aria-pressed')).toBe('false')
    // 暖阳之后回到日间
    expect(button.attributes('aria-label')).toBe('切换到日间模式')
    expect(localStorage.getItem(THEME_KEY)).toBe('warm')
  })

  it('暖阳 → 日间完整循环，第三次点击恢复日间', async () => {
    const wrapper = await mountApp()
    const button = themeButton(wrapper)

    await button.trigger('click')
    await button.trigger('click')
    await button.trigger('click')

    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(button.attributes('aria-label')).toBe('切换到夜间模式')
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
  })

  it('刷新后自动恢复上次选择的暖阳主题', async () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_KEY]: 'warm' }))

    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-warm')).toBe(true)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到日间模式')
  })

  it('暖阳主题下多个页面均保持配色状态', async () => {
    const wrapper = await mountApp()
    const button = themeButton(wrapper)
    await button.trigger('click')
    await button.trigger('click')

    for (const path of ['/computed/basic', '/form/complex', '/list/keyed']) {
      await router.push(path)
      await flushPromises()

      expect(document.body.classList.contains('theme-warm')).toBe(true)
      expect(document.body.classList.contains('theme-dark')).toBe(false)
      expect(wrapper.find('.app-content').exists()).toBe(true)
      expect(wrapper.find('.app-content').text().length).toBeGreaterThan(0)
    }
  })

  it('非法本地存储值回退到日间模式', async () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_KEY]: 'unknown-theme' }))

    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到夜间模式')
  })
})
