import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia } from 'pinia'
import Antd from 'ant-design-vue'
import App from '@/App.vue'
import router from '@/router'
import { THEMES } from '@/theme/themes'

const THEME_KEY = 'vue-app:theme-mode'
const LAST_THEME_KEY = 'vue-app:last-theme'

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
  document.body.classList.remove('theme-dark', 'theme-warm', 'theme-eye-care', 'theme-eye-green')
  // 清理上一个用例遗留的主题菜单浮层
  document.querySelectorAll('.theme-menu-overlay').forEach((el) => el.remove())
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

function themeMenuTrigger(wrapper) {
  return wrapper.find('.theme-menu-trigger')
}

/** 打开顶部「扩展主题」下拉菜单 */
async function openThemeMenu(wrapper) {
  await themeMenuTrigger(wrapper).trigger('click')
  await flushPromises()
  await nextTick()
}

/** 读取当前渲染出的扩展主题菜单项 */
function themeMenuItems() {
  return [...document.querySelectorAll('.theme-menu-overlay .ant-dropdown-menu-item')]
}

/** 点击扩展主题菜单中的某一项 */
async function clickThemeMenuItem(label) {
  const item = themeMenuItems().find((el) => el.textContent.includes(label))
  expect(item, `扩展主题菜单中找不到 ${label}`).toBeTruthy()
  item.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
  await nextTick()
}

async function switchToWarm(wrapper) {
  await openThemeMenu(wrapper)
  await clickThemeMenuItem('暖阳')
}

describe('夜间模式', () => {
  it('默认使用日间模式，切换控件可访问', async () => {
    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(themeButton(wrapper).exists()).toBe(true)
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('false')
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到夜间模式')
    // 扩展主题入口独立存在
    expect(themeMenuTrigger(wrapper).exists()).toBe(true)
    expect(themeMenuTrigger(wrapper).attributes('aria-label')).toBe('更多主题色')
  })

  it('点击后切换到夜间模式，并写入本地存储，无过渡类', async () => {
    const wrapper = await mountApp()

    await themeButton(wrapper).trigger('click')

    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('true')
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到日间模式')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    // 主题切换即时生效，不再挂载任何过渡类
    expect(document.documentElement.classList.contains('theme-transition')).toBe(false)
  })

  it('连续切换主题即时生效，不残留过渡类或定时器副作用', async () => {
    const wrapper = await mountApp()

    for (let i = 0; i < 4; i++) {
      await themeButton(wrapper).trigger('click')
      expect(document.documentElement.classList.contains('theme-transition')).toBe(false)
    }

    // 偶数次切换回到日间，主题状态正确且无动画类残留
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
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

describe('暖阳主题（独立扩展主题入口）', () => {
  it('通过扩展主题菜单进入暖阳，并高亮当前主题项', async () => {
    const wrapper = await mountApp()

    await openThemeMenu(wrapper)

    // 菜单按 THEME_MENU_GROUPS 渲染：分组标题 + 色块
    const overlay = document.querySelector('.theme-menu-overlay')
    expect(overlay).toBeTruthy()
    expect(overlay.textContent).toContain('暖阳色系')
    expect(overlay.textContent).toContain('暖阳')
    expect(overlay.querySelector('.theme-swatch')).toBeTruthy()

    await clickThemeMenuItem('暖阳')

    expect(document.body.classList.contains('theme-warm')).toBe(true)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('warm')
    // 基础切换按钮不参与扩展主题循环，只表示回到日间
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('false')
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到日间模式')

    // 再次打开菜单，当前主题处于选中态
    await openThemeMenu(wrapper)
    const selected = document.querySelector('.theme-menu-overlay .ant-dropdown-menu-item-selected')
    expect(selected).toBeTruthy()
    expect(selected.textContent).toContain('暖阳')
  })

  it('暖阳下点击基础切换按钮回到日间，再切到夜间不残留暖阳样式', async () => {
    const wrapper = await mountApp()
    await switchToWarm(wrapper)

    await themeButton(wrapper).trigger('click') // 暖阳 → 日间

    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到夜间模式')

    await themeButton(wrapper).trigger('click') // 日间 → 夜间

    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(themeButton(wrapper).attributes('aria-pressed')).toBe('true')
  })

  it('刷新后自动恢复上次选择的暖阳主题', async () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_KEY]: 'warm' }))

    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-warm')).toBe(true)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到日间模式')

    await openThemeMenu(wrapper)
    const selected = document.querySelector('.theme-menu-overlay .ant-dropdown-menu-item-selected')
    expect(selected.textContent).toContain('暖阳')
  })

  it('暖阳主题下多个页面均保持配色状态', async () => {
    const wrapper = await mountApp()
    await switchToWarm(wrapper)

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

describe('护眼模式（系统设置）', () => {
  function eyeCareSwitch(wrapper) {
    return wrapper.find('.eye-care-switch')
  }

  it('设置页提供护眼模式开关，默认关闭', async () => {
    const wrapper = await mountApp('/settings')

    expect(wrapper.text()).toContain('主题设置')
    expect(eyeCareSwitch(wrapper).exists()).toBe(true)
    expect(eyeCareSwitch(wrapper).classes()).not.toContain('ant-switch-checked')
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(wrapper.find('.theme-tag').text()).toBe('日间')
  })

  it('开启后应用护眼配色并持久化，关闭后恢复原主题', async () => {
    const wrapper = await mountApp('/settings')

    // 先切到夜间，作为关闭护眼模式后应恢复的主题
    await themeButton(wrapper).trigger('click')
    expect(localStorage.getItem(LAST_THEME_KEY)).toBe('dark')

    await eyeCareSwitch(wrapper).trigger('click')

    expect(document.body.classList.contains('theme-eye-care')).toBe(true)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('eyeCare')
    // 护眼状态不覆盖「上一次非护眼主题」
    expect(localStorage.getItem(LAST_THEME_KEY)).toBe('dark')
    expect(eyeCareSwitch(wrapper).classes()).toContain('ant-switch-checked')
    expect(wrapper.find('.theme-tag').text()).toBe('护眼模式')

    await eyeCareSwitch(wrapper).trigger('click')

    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(eyeCareSwitch(wrapper).classes()).not.toContain('ant-switch-checked')
  })

  it('重启后自动恢复护眼模式，关闭时回到上次主题', async () => {
    vi.stubGlobal(
      'localStorage',
      createStorage({ [THEME_KEY]: 'eyeCare', [LAST_THEME_KEY]: 'warm' }),
    )

    const wrapper = await mountApp('/settings')

    expect(document.body.classList.contains('theme-eye-care')).toBe(true)
    expect(eyeCareSwitch(wrapper).classes()).toContain('ant-switch-checked')
    expect(wrapper.find('.theme-tag').text()).toBe('护眼模式')

    await eyeCareSwitch(wrapper).trigger('click')

    expect(document.body.classList.contains('theme-warm')).toBe(true)
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('warm')
  })

  it('护眼模式下选择其他主题会自动退出护眼模式，无样式残留', async () => {
    const wrapper = await mountApp('/settings')
    await eyeCareSwitch(wrapper).trigger('click')
    expect(document.body.classList.contains('theme-eye-care')).toBe(true)

    // 扩展主题菜单：暖阳
    await openThemeMenu(wrapper)
    await clickThemeMenuItem('暖阳')

    expect(document.body.classList.contains('theme-warm')).toBe(true)
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(eyeCareSwitch(wrapper).classes()).not.toContain('ant-switch-checked')

    // 基础切换按钮：重新开启护眼后点击，应回到日间
    await eyeCareSwitch(wrapper).trigger('click')
    expect(document.body.classList.contains('theme-eye-care')).toBe(true)

    await themeButton(wrapper).trigger('click')

    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(document.body.classList.contains('theme-dark')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
  })

  it('护眼模式在多个页面均保持配色状态', async () => {
    const wrapper = await mountApp('/settings')
    await eyeCareSwitch(wrapper).trigger('click')

    for (const path of ['/', '/computed/basic', '/form/complex', '/list/keyed', '/settings']) {
      await router.push(path)
      await flushPromises()

      expect(document.body.classList.contains('theme-eye-care')).toBe(true)
      expect(wrapper.find('.app-content').exists()).toBe(true)
      expect(wrapper.find('.app-content').text().length).toBeGreaterThan(0)
    }
  })
})

describe('护眼主题（顶部主题菜单入口）', () => {
  function eyeCareMenuItem() {
    return themeMenuItems().find((el) => el.textContent.includes('护眼模式'))
  }

  it('顶部主题菜单包含护眼主题入口，默认显示关闭', async () => {
    const wrapper = await mountApp()

    await openThemeMenu(wrapper)

    const overlay = document.querySelector('.theme-menu-overlay')
    expect(overlay.textContent).toContain('护眼主题')
    expect(eyeCareMenuItem()).toBeTruthy()
    expect(eyeCareMenuItem().querySelector('.theme-toggle-state').textContent.trim()).toBe('关')
  })

  it('点击护眼主题入口开启护眼，菜单项高亮并显示开启', async () => {
    const wrapper = await mountApp()

    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼模式')

    expect(document.body.classList.contains('theme-eye-care')).toBe(true)
    expect(localStorage.getItem(THEME_KEY)).toBe('eyeCare')

    await openThemeMenu(wrapper)
    expect(eyeCareMenuItem().classList.contains('ant-dropdown-menu-item-selected')).toBe(true)
    expect(eyeCareMenuItem().querySelector('.theme-toggle-state').textContent.trim()).toBe('开')
  })

  it('再次点击护眼主题入口关闭护眼并恢复开启前的主题', async () => {
    const wrapper = await mountApp()

    // 先切到夜间，作为关闭护眼后应恢复的主题
    await themeButton(wrapper).trigger('click')
    expect(localStorage.getItem(LAST_THEME_KEY)).toBe('dark')

    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼模式') // 开启
    expect(document.body.classList.contains('theme-eye-care')).toBe(true)

    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼模式') // 关闭
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('顶部菜单与系统设置护眼开关状态双向同步', async () => {
    const wrapper = await mountApp('/settings')
    const eyeCareSwitch = wrapper.find('.eye-care-switch')

    // 通过顶部菜单开启 → 设置页开关与当前主题标签同步
    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼模式')
    expect(eyeCareSwitch.classes()).toContain('ant-switch-checked')
    expect(wrapper.find('.theme-tag').text()).toBe('护眼模式')

    // 通过系统设置关闭 → 菜单项同步为关闭
    await eyeCareSwitch.trigger('click')
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)

    await openThemeMenu(wrapper)
    expect(eyeCareMenuItem().classList.contains('ant-dropdown-menu-item-selected')).toBe(false)
    expect(eyeCareMenuItem().querySelector('.theme-toggle-state').textContent.trim()).toBe('关')
  })
})

describe('护眼绿主题（扩展主题入口）', () => {
  async function switchToEyeGreen(wrapper) {
    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼绿')
  }

  it('顶部扩展主题菜单展示护眼绿分组、色块与文案', async () => {
    const wrapper = await mountApp()

    await openThemeMenu(wrapper)

    const overlay = document.querySelector('.theme-menu-overlay')
    expect(overlay.textContent).toContain('护眼绿色系')
    expect(overlay.textContent).toContain('护眼绿')
    const item = themeMenuItems().find((el) => el.textContent.includes('护眼绿'))
    expect(item).toBeTruthy()
    expect(item.querySelector('.theme-swatch')).toBeTruthy()
  })

  it('选择护眼绿后应用配色、持久化并高亮菜单项', async () => {
    const wrapper = await mountApp()

    await switchToEyeGreen(wrapper)

    expect(document.body.classList.contains('theme-eye-green')).toBe(true)
    expect(document.body.classList.contains('theme-warm')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('eyeGreen')
    expect(themeButton(wrapper).attributes('aria-label')).toBe('切换到日间模式')

    await openThemeMenu(wrapper)
    const selected = document.querySelector('.theme-menu-overlay .ant-dropdown-menu-item-selected')
    expect(selected.textContent).toContain('护眼绿')
  })

  it('刷新后自动恢复护眼绿主题', async () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_KEY]: 'eyeGreen' }))

    const wrapper = await mountApp()

    expect(document.body.classList.contains('theme-eye-green')).toBe(true)
    await openThemeMenu(wrapper)
    const selected = document.querySelector('.theme-menu-overlay .ant-dropdown-menu-item-selected')
    expect(selected.textContent).toContain('护眼绿')
  })

  it('护眼绿主题在多个页面均保持配色状态', async () => {
    const wrapper = await mountApp()
    await switchToEyeGreen(wrapper)

    for (const path of ['/computed/basic', '/form/complex', '/list/keyed']) {
      await router.push(path)
      await flushPromises()

      expect(document.body.classList.contains('theme-eye-green')).toBe(true)
      expect(wrapper.find('.app-content').exists()).toBe(true)
      expect(wrapper.find('.app-content').text().length).toBeGreaterThan(0)
    }
  }, 10000)

  it('护眼模式下选择护眼绿会自动退出护眼，无样式残留', async () => {
    const wrapper = await mountApp('/settings')
    const eyeCareSwitch = wrapper.find('.eye-care-switch')
    await eyeCareSwitch.trigger('click')
    expect(document.body.classList.contains('theme-eye-care')).toBe(true)

    await switchToEyeGreen(wrapper)

    expect(document.body.classList.contains('theme-eye-green')).toBe(true)
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(eyeCareSwitch.classes()).not.toContain('ant-switch-checked')
    expect(wrapper.find('.theme-tag').text()).toBe('护眼绿')
  })
})

describe('护眼主题内容区背景（主题定义值同步）', () => {
  const bgLayout = () => document.body.style.getPropertyValue('--theme-bg-layout')
  const bgContainer = () => document.body.style.getPropertyValue('--theme-bg-container')

  it('开启护眼模式后内容区背景变量等于该主题定义值', async () => {
    const wrapper = await mountApp('/settings')

    await wrapper.find('.eye-care-switch').trigger('click')

    expect(bgLayout()).toBe(THEMES.eyeCare.palette.bgLayout)
    expect(bgContainer()).toBe(THEMES.eyeCare.palette.bgContainer)
  })

  it('从护眼模式切到护眼绿时背景变量即时更新为新主题定义值，无旧值残留', async () => {
    const wrapper = await mountApp()

    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼模式')
    expect(bgLayout()).toBe(THEMES.eyeCare.palette.bgLayout)

    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼绿')

    expect(document.body.classList.contains('theme-eye-green')).toBe(true)
    expect(document.body.classList.contains('theme-eye-care')).toBe(false)
    expect(bgLayout()).toBe(THEMES.eyeGreen.palette.bgLayout)
    expect(bgContainer()).toBe(THEMES.eyeGreen.palette.bgContainer)
  })

  it('从护眼绿切回护眼模式时背景变量即时更新，无需刷新', async () => {
    const wrapper = await mountApp()
    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼绿')
    expect(bgLayout()).toBe(THEMES.eyeGreen.palette.bgLayout)

    await openThemeMenu(wrapper)
    await clickThemeMenuItem('护眼模式')

    expect(document.body.classList.contains('theme-eye-care')).toBe(true)
    expect(bgLayout()).toBe(THEMES.eyeCare.palette.bgLayout)
    expect(bgContainer()).toBe(THEMES.eyeCare.palette.bgContainer)
  })

  it('关闭护眼模式恢复原主题后，背景变量同步恢复到该主题定义值', async () => {
    const wrapper = await mountApp('/settings')

    await themeButton(wrapper).trigger('click') // 日间 → 夜间
    await wrapper.find('.eye-care-switch').trigger('click') // 开启护眼
    expect(bgLayout()).toBe(THEMES.eyeCare.palette.bgLayout)

    await wrapper.find('.eye-care-switch').trigger('click') // 关闭护眼，回到夜间
    expect(document.body.classList.contains('theme-dark')).toBe(true)
    expect(bgLayout()).toBe(THEMES.dark.palette.bgLayout)
  })

  it('刷新后按持久化的护眼主题恢复背景变量', async () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_KEY]: 'eyeGreen' }))

    await mountApp()

    expect(bgLayout()).toBe(THEMES.eyeGreen.palette.bgLayout)
    expect(bgContainer()).toBe(THEMES.eyeGreen.palette.bgContainer)
  })
})
