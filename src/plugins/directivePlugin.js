// 指令只负责 DOM 行为，不保存业务状态；业务逻辑仍由组件维护。
const focus = {
  mounted(el, binding) {
    // 支持 v-focus 与 v-focus="false"：仅在未传值或值为 true 时聚焦
    if (binding.value !== false) el.focus()
  },
}

// WeakMap 存储每个元素的处理器；元素卸载后可被 GC，不会残留引用
const outsideHandlers = new WeakMap()

const clickOutside = {
  mounted(el, binding) {
    if (typeof binding.value !== 'function') {
      throw new TypeError('v-click-outside 的值必须是函数')
    }

    const handler = (event) => {
      // 元素内部（包括弹层内容）的点击不应触发“外部点击”
      if (el === event.target || el.contains(event.target)) return
      binding.value(event)
    }

    outsideHandlers.set(el, handler)
    // capture 保证其他元素即使 stopPropagation 也不会影响关闭逻辑
    document.addEventListener('pointerdown', handler, true)
  },
  updated(el, binding) {
    // 指令更新时替换回调，避免闭包引用旧的组件状态
    const previous = outsideHandlers.get(el)
    if (previous) document.removeEventListener('pointerdown', previous, true)

    const handler = (event) => {
      if (el === event.target || el.contains(event.target)) return
      binding.value(event)
    }
    outsideHandlers.set(el, handler)
    document.addEventListener('pointerdown', handler, true)
  },
  unmounted(el) {
    const handler = outsideHandlers.get(el)
    if (handler) document.removeEventListener('pointerdown', handler, true)
    outsideHandlers.delete(el)
  },
}

/** 一次安装整个指令集合，也可以在 app.directive 中按需单独注册。 */
export const directivePlugin = {
  install(app) {
    app.directive('focus', focus)
    app.directive('click-outside', clickOutside)
  },
}

export { focus, clickOutside }
export default directivePlugin
