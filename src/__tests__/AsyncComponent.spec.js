import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Antd from 'ant-design-vue'
import AsyncComponentView from '@/views/component-demos/AsyncComponentView.vue'
import router from '@/router'

let wrapper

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

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountView() {
  wrapper = mount(AsyncComponentView, {
    attachTo: document.body,
    global: {
      plugins: [Antd],
    },
  })
  return wrapper
}

function findButton(text) {
  return wrapper.findAll('button').find((button) => button.text().includes(text))
}

describe('异步组件懒加载 Demo', () => {
  it('演示路由已注册', () => {
    const resolved = router.resolve('/component/async-component')
    expect(resolved.name).toBe('component-async')
    expect(resolved.meta.title).toBe('异步组件懒加载')
  })

  it('初始只渲染占位内容，不执行异步加载器', () => {
    mountView()

    expect(wrapper.find('[data-async-panel]').exists()).toBe(false)
    expect(wrapper.find('.async-loading').exists()).toBe(false)
    expect(wrapper.find('.idle-placeholder').text()).toContain('尚未开始加载')
    expect(wrapper.text()).toContain('loader 调用：0 次')
    expect(findButton('加载组件')).toBeTruthy()
  })

  it('点击后立即进入加载态，成功后渲染组件、隐藏触发按钮并保留内部交互', async () => {
    mountView()

    await findButton('加载组件').trigger('click')
    await nextTick()

    expect(wrapper.find('.async-loading').exists()).toBe(true)
    expect(wrapper.find('.async-loading').text()).toContain('正在加载异步组件')
    expect(wrapper.text()).toContain('loader 调用：1 次')

    await vi.waitFor(
      () => {
        expect(wrapper.find('[data-async-panel]').exists()).toBe(true)
      },
      { timeout: 3000 },
    )

    expect(wrapper.find('.async-loading').exists()).toBe(false)
    expect(wrapper.find('.async-panel').text()).toContain('AsyncPanel 渲染成功')
    expect(findButton('加载组件')).toBeUndefined()
    expect(wrapper.text()).toContain('加载完成，「加载组件」按钮已隐藏')

    const counter = wrapper.find('.counter-button')
    await counter.trigger('click')
    expect(counter.text()).toContain('1 次')
    expect(console.info).toHaveBeenCalledWith(
      expect.stringContaining('AsyncPanel 资源加载成功'),
    )
  })

  it('加载失败时显示友好错误，点击重试后重新执行 loader 并渲染成功', async () => {
    mountView()

    await wrapper.find('.fail-switch').trigger('click')
    await nextTick()
    expect(wrapper.find('.fail-switch').attributes('aria-checked')).toBe('true')

    await findButton('加载组件').trigger('click')

    await vi.waitFor(
      () => {
        expect(wrapper.find('.async-error').exists()).toBe(true)
      },
      { timeout: 3000 },
    )

    expect(wrapper.find('.async-error').text()).toContain('异步组件加载失败')
    expect(wrapper.find('.async-error').text()).toContain('模拟网络异常')
    expect(wrapper.text()).toContain('loader 调用：1 次')
    expect(findButton('重新加载')).toBeTruthy()

    await findButton('重新加载').trigger('click')

    await vi.waitFor(
      () => {
        expect(wrapper.find('[data-async-panel]').exists()).toBe(true)
      },
      { timeout: 3000 },
    )

    expect(wrapper.text()).toContain('loader 调用：2 次')
    expect(wrapper.find('.async-error').exists()).toBe(false)
    expect(findButton('重新加载')).toBeUndefined()
  })
})
