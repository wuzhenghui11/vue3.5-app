import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import formatterPlugin, { useFormatter } from '@/plugins/formatterPlugin'
import directivePlugin from '@/plugins/directivePlugin'
import toastPlugin, { useToast } from '@/plugins/toastPlugin'
import router from '@/router'

let wrapper

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Vue 插件示例', () => {
  it('插件演示路由已注册', () => {
    const resolved = router.resolve('/plugin/examples')
    expect(resolved.name).toBe('plugin-examples')
    expect(resolved.meta.title).toBe('Vue 插件示例')
  })

  it('格式化插件同时支持 Composition API 和模板全局属性', () => {
    const Consumer = defineComponent({
      setup() {
        const formatter = useFormatter()
        return { amount: formatter.currency(12800) }
      },
      template: '<div><span data-inject>{{ amount }}</span><span data-global>{{ $format.number(1234567) }}</span></div>',
    })
    wrapper = mount(Consumer, {
      global: { plugins: [[formatterPlugin, { locale: 'zh-CN', currency: 'CNY' }]] },
    })

    expect(wrapper.get('[data-inject]').text()).toContain('12,800')
    expect(wrapper.get('[data-inject]').text()).toContain('¥')
    expect(wrapper.get('[data-global]').text()).toBe('1,234,567')
  })

  it('指令插件处理聚焦、内部点击、外部点击和卸载清理', async () => {
    const Consumer = defineComponent({
      data: () => ({ open: true, closeCount: 0 }),
      methods: {
        close() {
          if (!this.open) return
          this.open = false
          this.closeCount += 1
        },
      },
      template: `
        <div>
          <input v-focus data-focus />
          <div v-click-outside="close" data-inside><button data-menu>菜单</button></div>
          <button data-outside>外部</button>
          <span data-count>{{ closeCount }}</span>
        </div>`,
    })
    wrapper = mount(Consumer, {
      attachTo: document.body,
      global: { plugins: [directivePlugin] },
    })

    expect(document.activeElement).toBe(wrapper.get('[data-focus]').element)

    await wrapper.get('[data-inside]').trigger('pointerdown')
    expect(wrapper.get('[data-count]').text()).toBe('0')

    await wrapper.get('[data-outside]').trigger('pointerdown')
    expect(wrapper.get('[data-count]').text()).toBe('1')

    const removeSpy = vi.spyOn(document, 'removeEventListener')
    wrapper.unmount()
    expect(removeSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), true)
    wrapper = null
  })

  it('Toast 插件注册全局容器，支持成功消息、持续消息和自动关闭', async () => {
    vi.useFakeTimers()
    const Consumer = defineComponent({
      setup() {
        const toast = useToast()
        return { toast }
      },
      template: `
        <div>
          <button data-success @click="toast.success('保存成功', { duration: 1000 })">成功</button>
          <button data-error @click="toast.error('网络错误', { duration: 0 })">错误</button>
          <ToastHost />
        </div>`,
    })
    wrapper = mount(Consumer, {
      attachTo: document.body,
      global: { plugins: [toastPlugin] },
    })

    await wrapper.get('[data-success]').trigger('click')
    await wrapper.get('[data-error]').trigger('click')
    await nextTick()

    expect(document.body.textContent).toContain('保存成功')
    expect(document.body.textContent).toContain('网络错误')
    expect(wrapper.findComponent({ name: 'ToastHost' }).exists()).toBe(true)

    await vi.advanceTimersByTimeAsync(1000)
    await nextTick()
    expect(document.body.textContent).not.toContain('保存成功')
    expect(document.body.textContent).toContain('网络错误')

    // ToastHost 通过 Teleport 渲染到 body，关闭按钮不在组件 wrapper 的 DOM 子树内
    document.querySelector('.toast-close').click()
    await nextTick()
    expect(document.body.textContent).not.toContain('网络错误')
  })
})
