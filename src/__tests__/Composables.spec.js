import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, ref, toRef } from 'vue'
import router from '@/router'
import { useSharedFilter } from '@/composables/useSharedFilter'
import { useScrollProgress } from '@/composables/useScrollProgress'
import { useAsyncData } from '@/composables/useAsyncData'

let wrapper

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  // 共享筛选是模块单例，每个用例开始前恢复到默认值，避免用例间互相影响
  useSharedFilter().resetFilter()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('组合式函数示例', () => {
  it('三个示例路由已注册', () => {
    const cases = [
      ['/composables/shared-filter', 'composables-shared-filter'],
      ['/composables/scroll-progress', 'composables-scroll-progress'],
      ['/composables/async-data', 'composables-async-data'],
    ]
    for (const [path, name] of cases) {
      const resolved = router.resolve(path)
      expect(resolved.name).toBe(name)
      expect(resolved.meta.title).toBeTruthy()
    }
  })

  describe('useSharedFilter：状态共享类', () => {
    const Consumer = defineComponent({
      setup() {
        return useSharedFilter()
      },
      template: `
        <div>
          <span data-keyword>{{ filter.keyword }}</span>
          <span data-category>{{ filter.category }}</span>
          <span data-available>{{ filter.onlyAvailable }}</span>
          <span data-conditions>{{ activeConditions.length }}</span>
        </div>`,
    })

    it('两个独立组件共享同一份状态且派生条件实时更新', async () => {
      const first = mount(Consumer)
      const second = mount(Consumer)

      const api = useSharedFilter()
      api.setKeyword('按钮')
      await nextTick()

      expect(first.get('[data-keyword]').text()).toBe('按钮')
      expect(second.get('[data-keyword]').text()).toBe('按钮')
      expect(first.get('[data-conditions]').text()).toBe('1')
      expect(second.get('[data-conditions]').text()).toBe('1')

      api.setCategory('done')
      api.setOnlyAvailable(true)
      await nextTick()
      expect(first.get('[data-category]').text()).toBe('done')
      expect(first.get('[data-available]').text()).toBe('true')
      expect(second.get('[data-conditions]').text()).toBe('3')

      api.resetFilter()
      await nextTick()
      expect(second.get('[data-keyword]').text()).toBe('')
      expect(second.get('[data-category]').text()).toBe('all')
      expect(second.get('[data-available]').text()).toBe('false')
      expect(second.get('[data-conditions]').text()).toBe('0')

      first.unmount()
      second.unmount()
    })

    it('对非法参数做校验，readonly 状态不可直接修改', () => {
      const api = useSharedFilter()

      api.setKeyword(123)
      expect(api.filter.keyword).toBe('')

      api.setKeyword('a'.repeat(40))
      expect(api.filter.keyword).toHaveLength(30)

      api.setCategory('invalid')
      expect(api.filter.category).toBe('all')

      api.setOnlyAvailable('yes')
      expect(api.filter.onlyAvailable).toBe(true)

      // readonly 代理在开发环境给出警告并忽略写入
      api.filter.keyword = 'hacked'
      expect(api.filter.keyword).toBe('a'.repeat(30))
      expect(console.warn).toHaveBeenCalled()
    })
  })

  describe('useScrollProgress：副作用处理类', () => {
    const ScrollDemo = defineComponent({
      props: {
        enabled: { type: Boolean, default: true },
      },
      setup(props) {
        const boxRef = ref(null)
        const state = useScrollProgress(boxRef, { enabled: toRef(props, 'enabled') })
        return { boxRef, ...state }
      },
      template: `
        <div>
          <div ref="boxRef" class="box"></div>
          <span data-progress>{{ progress }}</span>
          <span data-top>{{ isAtTop }}</span>
          <span data-bottom>{{ isAtBottom }}</span>
        </div>`,
    })

    function stubRaf() {
      vi.useFakeTimers()
      vi.stubGlobal('requestAnimationFrame', (callback) => setTimeout(() => callback(0), 16))
      vi.stubGlobal('cancelAnimationFrame', (id) => clearTimeout(id))
    }

    function prepareBox(wrapper) {
      const box = wrapper.get('.box').element
      Object.defineProperty(box, 'scrollHeight', { value: 1000, configurable: true })
      Object.defineProperty(box, 'clientHeight', { value: 200, configurable: true })
      return box
    }

    it('滚动时计算进度，并在同一帧内合并多次 scroll', async () => {
      stubRaf()
      wrapper = mount(ScrollDemo)
      await nextTick()
      const box = prepareBox(wrapper)

      // 模拟同一帧内连续触发 3 次 scroll，只应调度一次 rAF
      box.scrollTop = 400
      box.dispatchEvent(new Event('scroll'))
      box.scrollTop = 400
      box.dispatchEvent(new Event('scroll'))
      box.dispatchEvent(new Event('scroll'))

      await vi.advanceTimersByTimeAsync(16)
      await nextTick()
      // 400 / (1000 - 200) = 0.5
      expect(wrapper.get('[data-progress]').text()).toBe('0.5')
      expect(wrapper.get('[data-top]').text()).toBe('false')
      expect(wrapper.get('[data-bottom]').text()).toBe('false')

      box.scrollTop = 800
      box.dispatchEvent(new Event('scroll'))
      await vi.advanceTimersByTimeAsync(16)
      await nextTick()
      expect(wrapper.get('[data-progress]').text()).toBe('1')
      expect(wrapper.get('[data-bottom]').text()).toBe('true')

      box.scrollTop = 0
      box.dispatchEvent(new Event('scroll'))
      await vi.advanceTimersByTimeAsync(16)
      await nextTick()
      expect(wrapper.get('[data-top]').text()).toBe('true')
    })

    it('enabled 关闭时移除监听并归零，重新开启后恢复监听', async () => {
      stubRaf()
      wrapper = mount(ScrollDemo)
      await nextTick()
      const box = prepareBox(wrapper)

      box.scrollTop = 400
      box.dispatchEvent(new Event('scroll'))
      await vi.advanceTimersByTimeAsync(16)
      await nextTick()
      expect(wrapper.get('[data-progress]').text()).toBe('0.5')

      await wrapper.setProps({ enabled: false })
      await nextTick()
      expect(wrapper.get('[data-progress]').text()).toBe('0')

      // 停用后滚动不应再更新进度
      box.scrollTop = 800
      box.dispatchEvent(new Event('scroll'))
      await vi.advanceTimersByTimeAsync(16)
      await nextTick()
      expect(wrapper.get('[data-progress]').text()).toBe('0')

      await wrapper.setProps({ enabled: true })
      await nextTick()
      box.scrollTop = 800
      box.dispatchEvent(new Event('scroll'))
      await vi.advanceTimersByTimeAsync(16)
      await nextTick()
      expect(wrapper.get('[data-progress]').text()).toBe('1')
    })

    it('组件卸载时移除监听器并取消未执行的动画帧', async () => {
      stubRaf()
      wrapper = mount(ScrollDemo)
      await nextTick()
      const box = prepareBox(wrapper)

      const removeSpy = vi.spyOn(box, 'removeEventListener')
      box.scrollTop = 400
      box.dispatchEvent(new Event('scroll'))
      wrapper.unmount()
      wrapper = null

      expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function))
    })

    it('传入非 DOM 元素时打印警告并降级为监听 window', async () => {
      const Invalid = defineComponent({
        setup() {
          return useScrollProgress(ref('not-an-element'))
        },
        template: '<div>{{ progress }}</div>',
      })
      wrapper = mount(Invalid)
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('[useScrollProgress] target 必须是 HTMLElement'),
      )
    })
  })

  describe('useAsyncData：业务逻辑封装类', () => {
    function mountConsumer(fetcher, options) {
      const Consumer = defineComponent({
        setup() {
          return useAsyncData(fetcher, options)
        },
        template: `
          <div>
            <span data-status>{{ status }}</span>
            <span data-loading>{{ loading }}</span>
            <span data-data>{{ Array.isArray(data) ? data.join(',') : data }}</span>
            <span data-error>{{ error ? error.message : '' }}</span>
          </div>`,
      })
      return mount(Consumer)
    }

    it('fetcher 不是函数时抛出 TypeError', () => {
      expect(() => useAsyncData('not-a-function')).toThrow(TypeError)
      expect(() => useAsyncData(null)).toThrow(TypeError)
    })

    it('维护 idle → pending → success 状态并传递参数与上下文', async () => {
      let resolveRequest
      const fetcher = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve
          }),
      )
      const onSuccess = vi.fn()
      wrapper = mountConsumer(fetcher, { initialData: [], onSuccess })

      expect(wrapper.get('[data-status]').text()).toBe('idle')

      const pending = wrapper.vm.execute('耳机')
      await nextTick()
      expect(wrapper.get('[data-status]').text()).toBe('pending')
      expect(wrapper.get('[data-loading]').text()).toBe('true')

      const context = fetcher.mock.calls[0][0]
      expect(context.args).toEqual(['耳机'])
      expect(context.attempt).toBe(1)
      expect(context.signal).toBeTruthy()
      expect(fetcher).toHaveBeenCalledWith(expect.anything(), '耳机')

      resolveRequest(['无线降噪耳机'])
      await pending
      await nextTick()
      expect(wrapper.get('[data-status]').text()).toBe('success')
      expect(wrapper.get('[data-loading]').text()).toBe('false')
      expect(wrapper.get('[data-data]').text()).toBe('无线降噪耳机')
      expect(onSuccess).toHaveBeenCalledWith(['无线降噪耳机'])
    })

    it('捕获同步与异步异常，写入 error 并支持 refresh 重试', async () => {
      const fetcher = vi
        .fn()
        .mockRejectedValueOnce(new Error('服务暂时不可用'))
        .mockResolvedValueOnce(['重试成功'])
      const onError = vi.fn()
      wrapper = mountConsumer(fetcher, { initialData: [], onError })

      await wrapper.vm.execute('键盘')
      await nextTick()
      expect(wrapper.get('[data-status]').text()).toBe('error')
      expect(wrapper.get('[data-error]').text()).toBe('服务暂时不可用')
      expect(onError).toHaveBeenCalledTimes(1)

      // refresh 复用上一次 execute 的参数
      await wrapper.vm.refresh()
      await nextTick()
      expect(fetcher).toHaveBeenLastCalledWith(expect.anything(), '键盘')
      expect(wrapper.get('[data-status]').text()).toBe('success')
      expect(wrapper.get('[data-data]').text()).toBe('重试成功')
      expect(wrapper.get('[data-error]').text()).toBe('')
    })

    it('并发请求时丢弃过期结果，并中止旧请求', async () => {
      const pendingRequests = []
      const fetcher = vi.fn(
        (context, keyword) =>
          new Promise((resolve) => {
            pendingRequests.push({ context, keyword, resolve })
          }),
      )
      wrapper = mountConsumer(fetcher, { initialData: [] })

      const first = wrapper.vm.execute('first')
      const second = wrapper.vm.execute('second')

      expect(pendingRequests).toHaveLength(2)
      expect(pendingRequests[0].context.signal.aborted).toBe(true)
      expect(pendingRequests[1].context.signal.aborted).toBe(false)

      // 新请求先返回
      pendingRequests[1].resolve(['second-result'])
      await second
      await nextTick()
      expect(wrapper.get('[data-data]').text()).toBe('second-result')

      // 旧请求后返回，结果必须被静默丢弃
      pendingRequests[0].resolve(['first-result'])
      await first
      await nextTick()
      expect(wrapper.get('[data-data]').text()).toBe('second-result')
      expect(wrapper.get('[data-status]').text()).toBe('success')
    })

    it('cancel 中止在途请求并忽略其结果', async () => {
      let resolveRequest
      const fetcher = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve
          }),
      )
      wrapper = mountConsumer(fetcher, { initialData: [] })

      const pending = wrapper.vm.execute()
      await nextTick()
      const signal = fetcher.mock.calls[0][0].signal

      wrapper.vm.cancel()
      await nextTick()
      expect(signal.aborted).toBe(true)
      expect(wrapper.get('[data-status]').text()).toBe('idle')

      resolveRequest(['不应该出现'])
      await pending
      await nextTick()
      expect(wrapper.get('[data-data]').text()).toBe('')
      expect(wrapper.get('[data-status]').text()).toBe('idle')
    })

    it('组件卸载时自动中止在途请求', async () => {
      let resolveRequest
      const fetcher = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve
          }),
      )
      wrapper = mountConsumer(fetcher, { initialData: [] })

      const pending = wrapper.vm.execute('abc')
      await nextTick()
      const signal = fetcher.mock.calls[0][0].signal

      wrapper.unmount()
      wrapper = null

      expect(signal.aborted).toBe(true)
      resolveRequest(['late'])
      await pending
    })
  })
})
