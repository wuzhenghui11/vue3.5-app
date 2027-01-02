import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia } from 'pinia'
import Antd from 'ant-design-vue'
import App from '@/App.vue'
import router from '@/router'
import formatterPlugin from '@/plugins/formatterPlugin'
import directivePlugin from '@/plugins/directivePlugin'
import toastPlugin from '@/plugins/toastPlugin'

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
      plugins: [Antd, router, createPinia(), formatterPlugin, directivePlugin, toastPlugin],
    },
  })

  await flushPromises()
  return wrapper
}

function uniqueHrefs(wrapper) {
  return [...new Set(wrapper.findAll('.ant-menu-item a').map((a) => a.attributes('href')))]
}

/**
 * 路由使用 hash 模式时，菜单链接的 href 形如 "#/computed/basic"；
 * 与 router.currentRoute.path（形如 "/computed/basic"）比较前需要去掉 hash 前缀。
 */
function hrefToPath(href) {
  if (!href) return href
  return href.startsWith('#') ? href.slice(1) : href
}

/** 带 redirect 的菜单点击后会落到重定向目标，按路由表计算最终路径 */
function expectedPathOf(href) {
  const path = hrefToPath(href)
  const record = router.getRoutes().find((route) => route.path === path)
  const redirect = record?.redirect
  return typeof redirect === 'string' ? hrefToPath(redirect) : path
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
    const hrefs = uniqueHrefs(wrapper).map(hrefToPath)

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
      .map((a) => hrefToPath(a.attributes('href')))

    expect(childHrefs).toContain('/computed/basic')
    expect(childHrefs).toContain('/computed/writable')
    expect(childHrefs).toContain('/computed/list')
  })

  it('菜单名称通过原生 title 完整展示，不再使用自定义 tooltip', async () => {
    const wrapper = await mountApp()
    const computedMenu = findSubMenu(wrapper, 'Computed 总览')
    const groupTitle = computedMenu.find('.menu-title-wrap')
    const menuLinks = computedMenu.findAll('.ant-menu-item a')
    const basicLink = menuLinks.find(
      (link) => hrefToPath(link.attributes('href')) === '/computed/basic',
    )
    const overviewLink = menuLinks.find(
      (link) => hrefToPath(link.attributes('href')) === '/computed',
    )

    expect(groupTitle.attributes('title')).toBe(groupTitle.text())
    expect(basicLink.attributes('title')).toBe(basicLink.text())
    expect(overviewLink.attributes('title')).toBe(`总览 · ${groupTitle.text()}`)
    expect(wrapper.find('.menu-tooltip').exists()).toBe(false)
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

      const expectedPath = expectedPathOf(href)
      await vi.waitFor(
        () => {
          expect(router.currentRoute.value.path, `点击 ${href} 后路由不正确`).toBe(
            expectedPath,
          )

          const selectedHrefs = wrapper
            .findAll('.ant-menu-item-selected a')
            .map((item) => hrefToPath(item.attributes('href')))

          expect(selectedHrefs, `点击 ${href} 后高亮不正确`).toContain(expectedPath)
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

  it('面包屑按路由层级生成，最后一级不可点击且带 aria-current', async () => {
    const wrapper = await mountApp()

    await router.push('/computed/param')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/computed/param')
    })

    const crumbs = wrapper.findAll('.app-breadcrumb-bar .ant-breadcrumb li')
    // 面包屑位于滚动内容区内部（随内容滚动），不再固定在视口中
    const content = wrapper.find('.app-content')
    const bar = content.find('.app-breadcrumb-bar')
    expect(bar.exists()).toBe(true)
    expect(wrapper.find('.app-main > .app-breadcrumb-bar').exists()).toBe(false)
    expect(bar.element.nextElementSibling?.classList.contains('app-scroll')).toBe(true)
    // li 内包含分隔符文本，这里去掉后再比较标题
    expect(crumbs.map((item) => item.text().replace(/›/g, '').trim())).toEqual([
      '首页',
      'Computed 总览',
      '参数化 computed',
    ])

    // 最后一级：不可点击的 span，并标记 aria-current="page"
    const last = crumbs[crumbs.length - 1]
    expect(last.find('a').exists()).toBe(false)
    expect(last.find('[aria-current="page"]').exists()).toBe(true)

    // 父级：可点击并通过路由跳转
    const parentLink = crumbs[1].find('a')
    expect(parentLink.exists()).toBe(true)
    await parentLink.trigger('click')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/computed')
    })
  })

  it('侧栏宽度可拖拽调整、限制在 200–500px 并持久化', async () => {
    const wrapper = await mountApp()
    const main = () => wrapper.find('.app-main')

    expect(main().attributes('style')).toContain('margin-left: 248px')

    const handle = wrapper.find('.sider-resizer')
    expect(handle.exists()).toBe(true)

    const drag = async (from, to) => {
      handle.element.dispatchEvent(
        new MouseEvent('pointerdown', { clientX: from, bubbles: true }),
      )
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: to }))
      window.dispatchEvent(new MouseEvent('pointerup'))
      await wrapper.vm.$nextTick()
    }

    // 向右拖到 300px
    await drag(248, 300)
    expect(main().attributes('style')).toContain('margin-left: 300px')
    expect(localStorage.getItem('vue-app:sider-width')).toBe('300')

    // 超过上限 → 夹到 500px
    await drag(300, 900)
    expect(main().attributes('style')).toContain('margin-left: 500px')

    // 低于下限 → 夹到 200px
    await drag(500, 0)
    expect(main().attributes('style')).toContain('margin-left: 200px')
    expect(localStorage.getItem('vue-app:sider-width')).toBe('200')

    // 重新挂载后恢复上次宽度
    wrapper.unmount()
    const wrapper2 = await mountApp()
    expect(wrapper2.find('.app-main').attributes('style')).toContain('margin-left: 200px')
  })

  it('窄屏下只显示首页与当前页', async () => {
    const originWidth = window.innerWidth
    window.innerWidth = 500

    try {
      const wrapper = await mountApp()

      await router.push('/computed/param')
      await vi.waitFor(() => {
        expect(router.currentRoute.value.path).toBe('/computed/param')
      })

      const texts = wrapper
        .findAll('.app-breadcrumb-bar .ant-breadcrumb li')
        .map((item) => item.text().replace(/›/g, '').trim())

      expect(texts).toEqual(['首页', '参数化 computed'])
    } finally {
      window.innerWidth = originWidth
    }
  })

  it('新增的解构 prop demo 可通过路由访问并正确渲染', async () => {
    const wrapper = await mountApp()

    await router.push('/component/prop-destructure')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/component/prop-destructure')
    })
    await flushPromises()

    expect(wrapper.find('.app-content').text()).toContain('解构 prop 的响应性')
    expect(wrapper.find('.row.bad').text()).toContain('当前值：0')

    const selectedHrefs = wrapper
      .findAll('.ant-menu-item-selected a')
      .map((item) => hrefToPath(item.attributes('href')))
    expect(selectedHrefs).toContain('/component/prop-destructure')

    // 点击父组件按钮：错误写法停在旧值，两种正确写法都跟着更新
    const addButton = wrapper.findAll('button').find((btn) => btn.text().includes('count + 1'))
    expect(addButton, '找不到 count + 1 按钮').toBeTruthy()
    await addButton.trigger('click')
    await flushPromises()

    expect(wrapper.find('.row.bad').text()).toContain('当前值：0')
    for (const row of wrapper.findAll('.row.good')) {
      expect(row.text()).toContain('当前值：1')
    }
  })

  it('新增的单向数据流 demo 可通过路由访问，父子状态同步且流向清晰', async () => {
    const wrapper = await mountApp()

    await router.push('/component/one-way-flow')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/component/one-way-flow')
    })
    await flushPromises()

    expect(wrapper.find('.app-content').text()).toContain('单向数据流')
    expect(wrapper.find('.flow-value').text()).toBe('10')
    expect(wrapper.find('.child-prop-value').text()).toBe('10')
    expect(wrapper.find('.child-double').text()).toBe('20')

    const selectedHrefs = wrapper
      .findAll('.ant-menu-item-selected a')
      .map((item) => hrefToPath(item.attributes('href')))
    expect(selectedHrefs).toContain('/component/one-way-flow')

    const findButton = (text) =>
      wrapper.findAll('button').find((btn) => btn.text().includes(text))

    // 父组件修改 → prop 向下同步到子组件（含派生值）
    await findButton('父组件：+1').trigger('click')
    await flushPromises()
    expect(wrapper.find('.flow-value').text()).toBe('11')
    expect(wrapper.find('.child-prop-value').text()).toBe('11')
    expect(wrapper.find('.child-prop-tag').text()).toContain('11')
    expect(wrapper.find('.child-double').text()).toBe('22')
    expect(wrapper.find('.log-dir.down').text()).toContain('父 → 子 (prop)')

    // 子组件 emit('update:count') → 父组件更新状态 → prop 回流到子组件自身
    await findButton('子组件：+1').trigger('click')
    await flushPromises()
    expect(wrapper.find('.flow-value').text()).toBe('12')
    expect(wrapper.find('.child-prop-value').text()).toBe('12')
    expect(wrapper.find('.child-double').text()).toBe('24')
    expect(wrapper.find('.log-dir.up').text()).toContain('子 → 父 (emit)')

    // 子组件重置 → 父与子同步归零
    await findButton('子组件：重置为 0').trigger('click')
    await flushPromises()
    expect(wrapper.find('.flow-value').text()).toBe('0')
    expect(wrapper.find('.child-prop-value').text()).toBe('0')
    expect(wrapper.find('.child-double').text()).toBe('0')
  })

  it('新增的 Props 校验 demo 可通过路由访问，三种校验方式生效', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      const wrapper = await mountApp()

      await router.push('/component/props-validation')
      await vi.waitFor(() => {
        expect(router.currentRoute.value.path).toBe('/component/props-validation')
      })
      await flushPromises()

      expect(wrapper.find('.app-content').text()).toContain('Props 校验')
      // 未传 profile / formatter 时，对象默认值与函数默认值生效
      expect(wrapper.find('.profile-name').text()).toBe('默认用户')
      expect(wrapper.find('.profile-level').text()).toBe('1')
      expect(wrapper.find('.formatted-text').text()).toBe('【默认格式化】Hello Vue')
      expect(wrapper.find('.status-tag').text()).toContain('合法')

      // 自定义校验：传入非法 status，validator 告警但不阻断渲染
      const illegalInput = wrapper
        .findAll('.ant-radio-button-wrapper input')
        .find((input) => input.attributes('value') === 'unknown')
      expect(illegalInput, '找不到 unknown 单选框').toBeTruthy()
      await illegalInput.trigger('change')
      await flushPromises()

      expect(wrapper.find('.status-tag').text()).toContain('非法')
      expect(wrapper.find('.validator-result').text()).toContain('不通过')
      expect(warnSpy.mock.calls.some(([msg]) => String(msg).includes('Invalid prop'))).toBe(true)

      // 切换为自定义对象与自定义函数
      const switches = wrapper.findAll('.ant-switch')
      expect(switches.length).toBe(2)
      await switches[0].trigger('click')
      await switches[1].trigger('click')
      await flushPromises()

      expect(wrapper.find('.profile-name').text()).toBe('自定义用户')
      expect(wrapper.find('.profile-level').text()).toBe('5')
      expect(wrapper.find('.formatted-text').text()).toBe('✦ HELLO VUE ✦')
    } finally {
      warnSpy.mockRestore()
    }
  })

  it('新增的事件校验 demo 可通过路由访问，两个场景校验与反馈正常', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      const wrapper = await mountApp()

      await router.push('/component/event-validation')
      await vi.waitFor(() => {
        expect(router.currentRoute.value.path).toBe('/component/event-validation')
      })
      await flushPromises()

      expect(wrapper.find('.app-content').text()).toContain('事件校验')
      const selectedHrefs = wrapper
        .findAll('.ant-menu-item-selected a')
        .map((item) => hrefToPath(item.attributes('href')))
      expect(selectedHrefs).toContain('/component/event-validation')

      const findButton = (text) =>
        wrapper.findAll('button').find((btn) => btn.text().includes(text))

      // 场景一：defineEmits 校验合法与非法事件参数
      await findButton('触发合法事件').trigger('click')
      await flushPromises()
      expect(wrapper.find('.emit-result').text()).toContain('校验通过')
      expect(wrapper.find('.emit-result').text()).toContain('"amount":50')

      await findButton('空 name').trigger('click')
      await flushPromises()
      expect(wrapper.find('.emit-result').text()).toContain('校验不通过')
      expect(warnSpy.mock.calls.some(([msg]) => String(msg).includes('Invalid event arguments'))).toBe(
        true,
      )

      // 场景二：Ant Design Form rules 校验
      const inputs = wrapper.findAll('input.field-control')
      expect(inputs.length).toBe(2)
      await inputs[0].setValue('bad-email')
      await inputs[0].trigger('blur')
      await inputs[1].setValue('15')
      await inputs[1].trigger('blur')
      await vi.waitFor(() => {
        expect(wrapper.findAll('.ant-form-item-explain-error').length).toBe(2)
      })

      await wrapper.find('form').trigger('submit')
      await vi.waitFor(() => {
        expect(wrapper.find('.form-submit-result').text()).toContain('提交校验不通过')
      })

      await inputs[0].setValue('vue@example.com')
      await inputs[1].setValue('25')
      await wrapper.find('form').trigger('submit')
      await vi.waitFor(() => {
        expect(wrapper.findAll('.ant-form-item-explain-error').length).toBe(0)
        expect(wrapper.find('.form-submit-result').text()).toContain('提交校验通过')
      })
      expect(wrapper.find('.log-list').text()).toContain('submit:form')
    } finally {
      warnSpy.mockRestore()
    }
  })

  it('新增的默认值工厂 demo 可通过路由访问，工厂独立与未包装共享均按预期表现', async () => {
    const wrapper = await mountApp()

    await router.push('/component/prop-defaults')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/component/prop-defaults')
    })
    await flushPromises()

    expect(wrapper.find('.app-content').text()).toContain('数组/对象默认值的工厂函数')
    const selectedHrefs = wrapper
      .findAll('.ant-menu-item-selected a')
      .map((item) => hrefToPath(item.attributes('href')))
    expect(selectedHrefs).toContain('/component/prop-defaults')

    const a = wrapper.find('.instance-a')
    const b = wrapper.find('.instance-b')
    expect(a.find('.tag-value').text()).toBe('vue / vite')
    expect(b.find('.tag-value').text()).toBe('vue / vite')
    expect(a.find('.profile-value').text()).toBe('访客 · Lv.1')
    expect(b.find('.profile-value').text()).toBe('访客 · Lv.1')
    expect(a.find('.legacy-value').text()).toContain('共 0 项')
    expect(b.find('.legacy-value').text()).toContain('共 0 项')
    expect(a.find('.model-value').text()).toBe('默认项')
    expect(b.find('.model-value').text()).toBe('默认项')
    expect(wrapper.find('.model-bound-a').text()).toContain('未传值')

    // 工厂默认值：修改实例 A 只影响 A
    await a.find('.add-tag').trigger('click')
    await flushPromises()
    expect(a.find('.tag-value').text()).toBe('vue / vite / 标签3')
    expect(b.find('.tag-value').text()).toBe('vue / vite')

    await a.find('.level-up').trigger('click')
    await flushPromises()
    expect(a.find('.profile-value').text()).toBe('访客 · Lv.2')
    expect(b.find('.profile-value').text()).toBe('访客 · Lv.1')

    // 未包装默认值：修改实例 A 会同时影响实例 B（共享引用）
    await a.find('.pollute-legacy').trigger('click')
    await flushPromises()
    expect(a.find('.legacy-value').text()).toContain('污染1')
    expect(b.find('.legacy-value').text()).toContain('污染1')
    expect(a.find('.legacy-value').text()).toContain('共 1 项')
    expect(b.find('.legacy-value').text()).toContain('共 1 项')

    // defineModel 默认值工厂：A 独立变化并回流父组件绑定值，B 不受影响
    await a.find('.add-selected').trigger('click')
    await flushPromises()
    expect(a.find('.model-value').text()).toBe('默认项 / 模型项2')
    expect(b.find('.model-value').text()).toBe('默认项')
    expect(wrapper.find('.model-bound-a').text()).toContain('默认项 / 模型项2')
    expect(wrapper.find('.model-bound-b').text()).toContain('未传值')
  })

  it('源码入口默认隐藏，悬停展开浮层，确认后通过本地端点或 URL scheme 打开', async () => {
    const wrapper = await mountApp()

    await router.push('/component/prop-defaults')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/component/prop-defaults')
    })
    await flushPromises()

    const dock = wrapper.find('.source-links')
    expect(dock.exists()).toBe(true)
    // 默认隐藏
    expect(dock.classes()).not.toContain('is-expanded')
    expect(wrapper.find('.source-trigger').attributes('aria-expanded')).toBe('false')

    // 悬停触发区：展开浮层
    await dock.trigger('mouseenter')
    expect(dock.classes()).toContain('is-expanded')
    expect(wrapper.find('.source-trigger').attributes('aria-expanded')).toBe('true')

    const pageLinks = wrapper.findAll('.source-file')
    const texts = pageLinks.map((link) => link.text())
    expect(texts[0]).toBe('src/views/component-demos/PropDefaultsView.vue')
    expect(texts).toContain('src/components/props-demos/PropDefaultsChild.vue')

    const pageHref = pageLinks[0].attributes('href')
    expect(pageHref.startsWith('vscode://file/')).toBe(true)
    expect(pageHref).not.toContain('vscode://file//')
    expect(decodeURIComponent(pageHref)).toContain('src/views/component-demos/PropDefaultsView.vue')
    expect(pageHref.endsWith(':1:1')).toBe(true)

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    })
    const originalFetch = globalThis.fetch
    vi.stubGlobal('fetch', fetchMock)
    try {
      // 点击路径先弹出确认框，不直接调用端点
      await pageLinks[0].trigger('click')
      await flushPromises()
      expect(fetchMock).not.toHaveBeenCalled()
      await vi.waitFor(() => {
        expect(document.querySelector('.ant-modal')).toBeTruthy()
      })
      expect(document.querySelector('.ant-modal').textContent).toContain(
        '确认用 VS Code 打开该文件？',
      )

      // 鼠标移出触发区后，确认框打开期间浮层保持展开
      await dock.trigger('mouseleave')
      await new Promise((resolve) => setTimeout(resolve, 250))
      expect(dock.classes()).toContain('is-expanded')

      // 取消：不打开编辑器；浮层随鼠标离开收起
      const cancelButton = [...document.querySelectorAll('.ant-modal button')].find((btn) =>
        btn.textContent.replace(/\s+/g, '').includes('取消'),
      )
      expect(cancelButton, '找不到取消按钮').toBeTruthy()
      cancelButton.click()
      await vi.waitFor(() => {
        expect(dock.classes()).not.toContain('is-expanded')
      })
      expect(fetchMock).not.toHaveBeenCalled()

      // 再次悬停展开并确认：才调用本地 /__open-editor 端点
      await dock.trigger('mouseenter')
      await wrapper.findAll('.source-file')[0].trigger('click')
      await flushPromises()
      const confirmButton = [...document.querySelectorAll('.ant-modal button')].find((btn) =>
        btn.textContent.replace(/\s+/g, '').includes('打开'),
      )
      expect(confirmButton, '找不到确认按钮').toBeTruthy()
      confirmButton.click()
      await flushPromises()

      expect(fetchMock).toHaveBeenCalledTimes(1)
      const [endpoint, options] = fetchMock.mock.calls[0]
      expect(endpoint).toBe('/__open-editor')
      expect(options.method).toBe('POST')
      const payload = JSON.parse(options.body)
      expect(payload.editor).toBe('vscode')
      expect(payload.file).toContain('PropDefaultsView.vue')
      expect(payload.line).toBe(1)
      expect(payload.column).toBe(1)
      expect(wrapper.find('.source-open-error').exists()).toBe(false)
    } finally {
      vi.stubGlobal('fetch', originalFetch)
      document
        .querySelectorAll('.ant-modal-root, .ant-modal-wrap, .ant-modal-mask, .ant-modal')
        .forEach((el) => el.remove())
    }

    // 切换路由后列表跟随当前页面变化
    await router.push('/component/event-validation')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/component/event-validation')
    })
    await flushPromises()
    const eventTexts = wrapper.findAll('.source-file').map((link) => link.text())
    expect(eventTexts[0]).toBe('src/views/component-demos/EventValidationView.vue')
    expect(eventTexts).toContain('src/components/event-demos/EventEmitValidatorChild.vue')

    // 鼠标移出后恢复隐藏
    await dock.trigger('mouseleave')
    await vi.waitFor(() => {
      expect(dock.classes()).not.toContain('is-expanded')
    })

    // 选择 Cursor 后持久化并切换 URL scheme
    localStorage.setItem('vue-app:source-editor', 'cursor')
    wrapper.unmount()
    const wrapper2 = await mountApp()
    await router.push('/component/prop-defaults')
    await vi.waitFor(() => {
      expect(wrapper2.find('.source-file').attributes('href')).toMatch(/^cursor:\/\/file\//)
    })
  })

  it('回到顶部按钮仅在内容区滚动后显示，点击后平滑滚动回顶部', async () => {
    const wrapper = await mountApp()

    await router.push('/component/prop-defaults')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/component/prop-defaults')
    })
    await flushPromises()

    const buttonWrap = wrapper.find('.back-to-top')
    expect(buttonWrap.exists()).toBe(true)
    expect(buttonWrap.classes()).not.toContain('is-visible')
    expect(buttonWrap.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.back-to-top-btn svg.back-to-top-icon').exists()).toBe(true)

    const content = wrapper.find('.app-content').element
    content.scrollTop = 180
    content.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(buttonWrap.classes()).toContain('is-visible')
    expect(buttonWrap.attributes('aria-hidden')).toBe('false')

    const scrollToMock = vi.fn()
    Object.defineProperty(content, 'scrollTo', {
      configurable: true,
      value: scrollToMock,
    })
    await wrapper.find('.back-to-top-btn').trigger('click')
    expect(scrollToMock).toHaveBeenCalledTimes(1)
    expect(scrollToMock).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })

    // 平滑滚动结束：scrollTop 归零并触发 scroll 事件后按钮隐藏
    content.scrollTop = 0
    content.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(buttonWrap.classes()).not.toContain('is-visible')
    expect(buttonWrap.attributes('aria-hidden')).toBe('true')
  })

  it('头部外部文档菜单提供 Vue 与 Ant Design Vue 两个外链菜单项', async () => {
    const wrapper = await mountApp()

    const trigger = wrapper.find('.external-links-trigger')
    expect(trigger.exists()).toBe(true)
    expect(trigger.attributes('aria-label')).toBe('外部文档')
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    // 原有头部菜单控件保留，且外部文档按钮排在右侧菜单首位
    expect(wrapper.find('.app-header .theme-toggle').exists()).toBe(true)
    expect(wrapper.find('.app-header .theme-menu-trigger').exists()).toBe(true)
    expect(wrapper.find('.app-header .app-trigger').exists()).toBe(true)
    const headerMenuTriggers = wrapper.findAll(
      '.app-header .external-links-trigger, .app-header .theme-toggle, .app-header .theme-menu-trigger',
    )
    expect(headerMenuTriggers).toHaveLength(3)
    expect(headerMenuTriggers[0].classes()).toContain('external-links-trigger')
    expect(headerMenuTriggers[1].classes()).toContain('theme-toggle')
    expect(headerMenuTriggers[2].classes()).toContain('theme-menu-trigger')

    try {
      await trigger.trigger('mouseenter')
      await flushPromises()
      await nextTick()
      await vi.waitFor(() => {
        expect(document.querySelectorAll('.external-links-overlay .external-link').length).toBe(2)
      })

      const links = [...document.querySelectorAll('.external-links-overlay .external-link')]
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        'https://cn.vuejs.org/',
        'https://antdv.com/docs/vue/introduce-cn/',
      ])
      expect(links.map((link) => link.textContent.replace(/\s+/g, ' ').trim())).toEqual([
        'Vue 官方文档',
        'Ant Design Vue 组件库',
      ])
      for (const link of links) {
        expect(link.getAttribute('target')).toBe('_blank')
        expect(link.getAttribute('rel')).toBe('noopener noreferrer')
        expect(link.getAttribute('aria-label')).toContain('在新标签页打开')
        const icon = link.querySelector('.external-link-icon')
        expect(icon, '缺少外链图标').toBeTruthy()
        expect(icon.getAttribute('aria-hidden')).toBe('true')
      }
      expect(trigger.attributes('aria-expanded')).toBe('true')
    } finally {
      document.querySelectorAll('.external-links-overlay').forEach((el) => el.remove())
    }
  })
})
