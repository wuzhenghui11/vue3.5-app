import { createToast, toastKey, useToast } from './toastService'
import ToastHost from '@/components/plugin-demos/ToastHost.vue'

/**
 * 组件类插件：负责注册全局展示容器，并把消息服务注入应用。
 * 页面只需要放置一次 <ToastHost />，任意组件都能调用 useToast()。
 */
export const toastPlugin = {
  install(app) {
    const toast = createToast()

    app.provide(toastKey, toast)
    app.config.globalProperties.$toast = toast
    app.component('ToastHost', ToastHost)

    // 应用销毁时清理未触发的定时器，避免内存泄漏
    app.onUnmount(() => toast.clear())
  },
}

export { useToast }
export default toastPlugin
