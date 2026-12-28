import { inject, reactive } from 'vue'

export const toastKey = Symbol('toast')

/** Toast 的状态服务：组件只负责渲染，展示、关闭和计时逻辑集中在这里。 */
export function createToast() {
  const messages = reactive([])
  const timers = new Map()
  let nextId = 0

  function dismiss(id) {
    const index = messages.findIndex((message) => message.id === id)
    if (index !== -1) messages.splice(index, 1)

    const timer = timers.get(id)
    if (timer) clearTimeout(timer)
    timers.delete(id)
  }

  function show(text, { type = 'info', duration = 3000 } = {}) {
    const id = ++nextId
    messages.push({ id, text, type })

    // duration 为 0 时保持显示，适合需要用户确认的错误消息
    if (duration > 0) timers.set(id, setTimeout(() => dismiss(id), duration))
    return id
  }

  function clear() {
    timers.forEach((timer) => clearTimeout(timer))
    timers.clear()
    messages.splice(0)
  }

  return {
    messages,
    show,
    dismiss,
    clear,
    success: (text, options) => show(text, { ...options, type: 'success' }),
    error: (text, options) => show(text, { ...options, type: 'error' }),
    info: (text, options) => show(text, { ...options, type: 'info' }),
  }
}

export function useToast() {
  const toast = inject(toastKey)
  if (!toast) throw new Error('请先通过 app.use(toastPlugin) 注册 Toast 插件')
  return toast
}
