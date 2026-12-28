import './assets/main.less'
import './assets/less/global.less'

import { createApp, ref } from 'vue'
import { createPinia } from 'pinia'

import Antd from 'ant-design-vue'

import App from './App.vue'
import router from './router'
import formatterPlugin from './plugins/formatterPlugin'
import directivePlugin from './plugins/directivePlugin'
import toastPlugin from './plugins/toastPlugin'

const app = createApp(App)

const pinia = createPinia()

function AddStoreProps(context) {
  console.dir(context)
  console.log(context.options.pluginProp)

  // 你可以直接通过在一个插件中返回包含特定属性的对象来为每个 store 都添加上特定属性
  context.store.hello = ref('hello')

  context.store.$subscribe(() => {
    console.log('store 发生了变化')
  })
  context.store.$onAction(() => {
    console.log('响应 store actions')
  })
  return {
    haha: 'haha',
  }
}

pinia.use(AddStoreProps)

app.use(pinia)
app.use(router)
// 全量注册 ant-design-vue；v4 使用 CSS-in-JS 运行时注入样式，无需单独引入 css
app.use(Antd)

// 插件只需在应用入口注册一次，之后所有组件都可以通过对应 API 使用
app.use(formatterPlugin, { locale: 'zh-CN', currency: 'CNY' })
app.use(directivePlugin)
app.use(toastPlugin)

app.mount('#app')
