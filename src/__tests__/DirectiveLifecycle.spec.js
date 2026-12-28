import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import router from '@/router'
import LifecycleTarget from '@/components/directive-demos/LifecycleTarget.vue'

let wrapper

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
})

describe('自定义指令全生命周期示例', () => {
  it('演示路由已注册', () => {
    const resolved = router.resolve('/directive/lifecycle')
    expect(resolved.name).toBe('directive-lifecycle')
    expect(resolved.meta.title).toBe('指令生命周期')
  })

  it('按 created → beforeMount → mounted → beforeUpdate → updated → beforeUnmount → unmounted 顺序触发', async () => {
    const events = []
    const onLog = (payload) => events.push(payload)

    wrapper = mount(LifecycleTarget, {
      props: { content: '第一版内容', version: 1, onLog },
    })

    // 挂载阶段：created / beforeMount / mounted
    expect(events.map((event) => event.hook)).toEqual([
      'created',
      'beforeMount',
      'mounted',
    ])

    const created = events[0]
    expect(created.detail.arg).toBe('panel')
    expect(created.detail.modifiers).toEqual(['track'])
    expect(created.detail.value).toEqual({ label: '演示目标元素', version: 1 })
    expect(created.detail.value.onLog).toBeUndefined()
    expect(created.detail.oldValue).toBeUndefined()
    expect(created.summary).toContain('arg=panel')
    expect(created.summary).toContain('modifiers=track')
    expect(created.summary).not.toContain('oldValue=')
    expect(created.timing).toBeTruthy()
    expect(created.element).toBe('div')
    expect(created.clock).toMatch(/^\d{2}:\d{2}:\d{2}\.\d{3}$/)
    expect(typeof created.perf).toBe('number')

    // 更新阶段：beforeUpdate / updated，oldValue 为上一版绑定值
    await wrapper.setProps({ content: '第二版内容', version: 2 })
    await nextTick()

    expect(events.slice(3).map((event) => event.hook)).toEqual([
      'beforeUpdate',
      'updated',
    ])
    const beforeUpdate = events[3]
    const updated = events[4]
    expect(beforeUpdate.detail.value).toEqual({ label: '演示目标元素', version: 2 })
    expect(beforeUpdate.detail.oldValue).toEqual({ label: '演示目标元素', version: 1 })
    expect(beforeUpdate.summary).toContain('oldValue=')
    expect(updated.detail.value.version).toBe(2)
    expect(wrapper.get('[data-target-content]').text()).toBe('第二版内容')
    expect(wrapper.get('[data-target-version]').text()).toContain('version = 2')

    // 卸载阶段：beforeUnmount / unmounted
    wrapper.unmount()
    wrapper = null

    expect(events.map((event) => event.hook)).toEqual([
      'created',
      'beforeMount',
      'mounted',
      'beforeUpdate',
      'updated',
      'beforeUnmount',
      'unmounted',
    ])
    expect(events[5].timing).toContain('即将从页面移除')
    expect(events[6].timing).toContain('已从页面移除')

    // 每个钩子都通过 console.log 输出了带钩子名的日志
    expect(console.log).toHaveBeenCalledTimes(7)
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('[v-lifecycle] created'),
      expect.objectContaining({ hook: 'created' }),
    )
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('[v-lifecycle] unmounted'),
      expect.objectContaining({ hook: 'unmounted' }),
    )
  })

  it('绑定值缺少 onLog 回调时仍正常执行并输出控制台日志', async () => {
    const Plain = {
      template: `<div v-lifecycle:plain="{ label: '无回调' }">plain</div>`,
    }
    const { vLifecycle } = await import('@/directives/lifecycleLog')
    wrapper = mount(Plain, {
      global: { directives: { lifecycle: vLifecycle } },
    })

    expect(console.log).toHaveBeenCalledTimes(3)
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('arg=plain'),
      expect.objectContaining({ hook: 'mounted' }),
    )
  })
})
