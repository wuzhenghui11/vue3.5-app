import { describe, it, expect, vi, beforeAll } from 'vitest'
import { mount } from '@vue/test-utils'
import Antd from 'ant-design-vue'
import WatchEffectAsyncView from '../views/watch-demos/WatchEffectAsyncView.vue'

// jsdom 未实现 matchMedia，而 antd 的响应式组件（Grid / List 等）依赖它，补一个桩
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

function mountDemo() {
  return mount(WatchEffectAsyncView, {
    global: { plugins: [Antd] },
  })
}

function findButton(wrapper, text) {
  return wrapper.findAll('button.ant-btn').find((b) => b.text().includes(text))
}

function logCount(wrapper) {
  return wrapper.findAll('.ant-list-item').length
}

describe('watch-demos 集成 Ant Design 组件', () => {
  it('通用 UI 组件已被替换为 antd 组件并正常渲染', () => {
    const wrapper = mountDemo()

    // 按钮 ≥ 3：syncDep +1、asyncDep +1、清空日志
    expect(wrapper.findAll('button.ant-btn').length).toBeGreaterThanOrEqual(3)
    // 复选框
    expect(wrapper.find('.ant-checkbox-wrapper').exists()).toBe(true)
    // 提示条
    expect(wrapper.findAll('.ant-alert').length).toBeGreaterThanOrEqual(2)
    // 卡片与列表
    expect(wrapper.findAll('.ant-card').length).toBeGreaterThanOrEqual(4)
    expect(wrapper.find('.ant-list').exists()).toBe(true)
  })

  it('替换组件后交互逻辑不变：await 后的依赖不被追踪', async () => {
    const wrapper = mountDemo()

    // watchEffect 首次执行（内部 sleep 400ms 后才记日志）
    await vi.waitFor(() => expect(logCount(wrapper)).toBe(1), { timeout: 3000 })

    // 点击「syncDep +1」（await 之前读取）→ 回调应重新执行
    await findButton(wrapper, 'syncDep').trigger('click')
    await vi.waitFor(() => expect(logCount(wrapper)).toBe(2), { timeout: 3000 })

    // 点击「asyncDep +1」（await 之后读取）→ 回调不应重新执行
    await findButton(wrapper, 'asyncDep').trigger('click')
    await new Promise((r) => setTimeout(r, 600))
    expect(logCount(wrapper)).toBe(2)
  })

  it('a-checkbox 切换修复版后，asyncDep 变化也能触发回调', async () => {
    const wrapper = mountDemo()

    // 勾选修复版（a-checkbox 内部是原生 input[type=checkbox]）
    await wrapper.find('.ant-checkbox-wrapper input').setValue(true)

    // 切换会重建 watchEffect：日志清空后重新执行一次
    await vi.waitFor(() => expect(logCount(wrapper)).toBe(1), { timeout: 3000 })

    // 此时点「asyncDep +1」应触发回调
    await findButton(wrapper, 'asyncDep').trigger('click')
    await vi.waitFor(() => expect(logCount(wrapper)).toBe(2), { timeout: 3000 })
  })
})
