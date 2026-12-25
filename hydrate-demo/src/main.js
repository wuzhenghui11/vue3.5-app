import { createSSRApp } from 'vue'
import App from './App.vue'

// 关键点：必须使用 createSSRApp + mount 复用水合流程，
// 普通 createApp 会清空服务端 HTML 重新渲染，defineAsyncComponent 的 hydrate 策略不会生效。
createSSRApp(App).mount('#app')
