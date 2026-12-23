import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import MyButton from '@/components/attrs-demos/MyButton.vue'
import BaseButton from '@/components/attrs-demos/BaseButton.vue'
import router from '@/router'

beforeEach(() => {
  vi.spyOn(console, 'group').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

function mountDemo(extraProps = {}) {
  const onClick = vi.fn()
  const onCustomPing = vi.fn()
  const wrapper = mount(MyButton, {
    props: {
      label: '提交表单',
      badge: '已声明',
      variant: 'primary',
      size: 'large',
      disabled: false,
      class: 'parent-custom-class',
      title: '透传 title',
      'data-role': 'demo-submit',
      onClick,
      onCustomPing,
      ...extraProps,
    },
  })
  return { wrapper, onClick, onCustomPing }
}

describe('Vue 组件 attribute 透传', () => {
  it('演示路由已注册', () => {
    const resolved = router.resolve('/component/attr-fallthrough')
    expect(resolved.name).toBe('component-attr-fallthrough')
    expect(resolved.meta.title).toBe('Attribute 透传')
  })

  it('MyButton 已声明的 props 与 emits 被消费，不会出现在透传集合中', async () => {
    const { wrapper, onClick } = mountDemo()
    const myButton = wrapper.findComponent(MyButton)
    const baseButton = wrapper.findComponent(BaseButton)

    // label / badge 在 MyButton 内部被消费并渲染
    expect(wrapper.find('.my-button-label').text()).toBe('提交表单')
    expect(wrapper.find('.my-button-badge').text()).toBe('已声明')

    // 已声明 props 不会透传给 BaseButton
    expect(baseButton.props()).toMatchObject({
      variant: 'primary',
      size: 'large',
      disabled: false,
    })
    expect(baseButton.props()).not.toHaveProperty('label')
    expect(baseButton.props()).not.toHaveProperty('badge')
    expect(wrapper.find('button.base-button').attributes('label')).toBeUndefined()
    expect(wrapper.find('button.base-button').attributes('badge')).toBeUndefined()

    // @click 已被 MyButton 声明，因此不会作为 onClick 进入 attrs
    expect(myButton.vm.$attrs).not.toHaveProperty('onClick')
    expect(baseButton.vm.$attrs).not.toHaveProperty('onClick')

    // 声明事件仍可通过 MyButton 重新 emit，父组件监听器正常触发
    await wrapper.find('button.base-button').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0][0]).toMatchObject({
      event: 'click',
      source: 'BaseButton 原生 button',
    })
  })

  it('未声明属性自动透传：匹配子组件 props 的成为 props，其余保留为 attrs', () => {
    const { wrapper } = mountDemo()
    const baseButton = wrapper.findComponent(BaseButton)
    const button = wrapper.find('button.base-button')

    // 符合 BaseButton props 声明的属性自动成为 props
    expect(baseButton.props()).toMatchObject({
      variant: 'primary',
      size: 'large',
      disabled: false,
    })
    expect(baseButton.vm.$attrs).not.toHaveProperty('variant')
    expect(baseButton.vm.$attrs).not.toHaveProperty('size')
    expect(baseButton.vm.$attrs).not.toHaveProperty('disabled')

    // 其余未声明属性保留在 BaseButton 的 attrs 中
    expect(baseButton.vm.$attrs).toMatchObject({
      class: 'parent-custom-class',
      title: '透传 title',
      'data-role': 'demo-submit',
    })

    // 并最终落到原生 button 上
    expect(button.classes()).toContain('base-button--primary')
    expect(button.classes()).toContain('base-button--large')
    expect(button.classes()).toContain('parent-custom-class')
    expect(button.attributes('title')).toBe('透传 title')
    expect(button.attributes('data-role')).toBe('demo-submit')

    // 接收面板展示实际接收到的 props 与 attrs
    const panelText = wrapper.find('.received-panel').text()
    expect(panelText).toContain('variant')
    expect(panelText).toContain('primary')
    expect(panelText).toContain('size')
    expect(panelText).toContain('large')
    expect(panelText).toContain('data-role')
    expect(panelText).toContain('demo-submit')
  })

  it('未在 MyButton emits 中声明的事件监听器作为 attrs 透传，可由 BaseButton 触发', async () => {
    const { wrapper, onClick, onCustomPing } = mountDemo()
    const myButton = wrapper.findComponent(MyButton)
    const baseButton = wrapper.findComponent(BaseButton)

    expect(myButton.vm.$attrs).toHaveProperty('onCustomPing')
    expect(baseButton.vm.$attrs).toHaveProperty('onCustomPing')
    expect(baseButton.vm.$attrs.onCustomPing).toEqual(expect.any(Function))

    const trigger = wrapper.find('.trigger-custom')
    expect(trigger.attributes('disabled')).toBeUndefined()
    await trigger.trigger('click')

    expect(onCustomPing).toHaveBeenCalledTimes(1)
    expect(onCustomPing.mock.calls[0][0]).toMatchObject({
      event: 'custom-ping',
      source: 'BaseButton 主动调用 attrs 中的监听器',
    })
    expect(onClick).not.toHaveBeenCalled()
    expect(wrapper.find('.received-panel').text()).toContain('custom-ping')
  })

  it('父组件更新未声明属性后，透传的 props 与 attrs 同步更新', async () => {
    const { wrapper, onClick } = mountDemo()

    await wrapper.setProps({
      variant: 'ghost',
      size: 'small',
      disabled: true,
      title: '更新后的 title',
    })

    const baseButton = wrapper.findComponent(BaseButton)
    const button = wrapper.find('button.base-button')

    expect(baseButton.props()).toMatchObject({
      variant: 'ghost',
      size: 'small',
      disabled: true,
    })
    expect(button.classes()).toContain('base-button--ghost')
    expect(button.classes()).toContain('base-button--small')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('title')).toBe('更新后的 title')

    await button.trigger('click')
    expect(onClick).not.toHaveBeenCalled()
  })

  it('控制台分别输出 MyButton 消费内容与 BaseButton 接收的透传结果', () => {
    mountDemo()

    const logs = console.log.mock.calls.map((args) => String(args[0])).join('\n')
    expect(logs).toContain('被 MyButton 消费的声明 props')
    expect(logs).toContain('被 MyButton 消费的声明 emits')
    expect(logs).toContain('成功透传给 BaseButton 的全部 attrs 键')
    expect(logs).toContain('其中未声明的事件侦听器')
    expect(logs).toContain('① 自动匹配为 props')
    expect(logs).toContain('② 其余 attrs')
    expect(logs).toContain('③ 事件')
  })
})
