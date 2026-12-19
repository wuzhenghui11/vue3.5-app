import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Button, Input, Select } from 'ant-design-vue'

describe('ant-design-vue 安装与基础渲染验证', () => {
  it('Button 正常渲染，带 ant 样式类与默认插槽内容', () => {
    const wrapper = mount(Button, {
      props: { type: 'primary' },
      slots: { default: '测试按钮' },
    })

    expect(wrapper.classes()).toContain('ant-btn')
    expect(wrapper.classes()).toContain('ant-btn-primary')
    expect(wrapper.text()).toBe('测试按钮')
  })

  it('Button 点击事件正常工作', async () => {
    let clicked = 0
    const wrapper = mount(Button, {
      props: { onClick: () => clicked++ },
      slots: { default: '点我' },
    })

    await wrapper.trigger('click')
    expect(clicked).toBe(1)
  })

  it('Input 支持 v-model 双向绑定', async () => {
    const wrapper = mount(Input, {
      props: { value: '初始', 'onUpdate:value': (v) => wrapper.setProps({ value: v }) },
    })

    const input = wrapper.find('input')
    expect(input.element.value).toBe('初始')

    await input.setValue('新值')
    expect(wrapper.props('value')).toBe('新值')
    expect(wrapper.classes()).toContain('ant-input')
  })

  it('Select 正常渲染', () => {
    const wrapper = mount(Select, {
      props: {
        options: [
          { label: '选项一', value: 'a' },
          { label: '选项二', value: 'b' },
        ],
      },
    })

    expect(wrapper.find('.ant-select').exists()).toBe(true)
  })
})
