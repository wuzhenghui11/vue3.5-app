import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
// ?inline 让 Vite 直接返回 CSS 字符串，便于服务端内联到 <head>，避免水合前样式闪烁
import styleCss from './style.css?inline'

/**
 * 服务端渲染入口：返回首屏 HTML 与需要内联的样式。
 * 异步组件的 loader 会在这里被 await，因此占位内容可以直接出现在 SSR HTML 中。
 */
export async function render() {
  const app = createSSRApp(App)
  const appHtml = await renderToString(app)
  return { appHtml, css: styleCss }
}
