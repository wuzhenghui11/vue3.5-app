import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer as createViteServer } from 'vite'

// 开发态 SSR 服务器：
// 1. Vite 以 middlewareMode 运行，负责编译 /src/*.js、SFC 与 HMR
// 2. 未命中静态资源的请求走 SSR：renderToString -> 填充 index.html 模板
const root = path.dirname(fileURLToPath(import.meta.url))
const port = Number(globalThis.process?.env?.HYDRATE_DEMO_PORT || 5174)

const vite = await createViteServer({
  root,
  configFile: path.join(root, 'vite.config.mjs'),
  appType: 'custom',
  server: {
    middlewareMode: true,
    hmr: { port: 24679 },
  },
})

const template = await fs.readFile(path.join(root, 'index.html'), 'utf-8')

const server = http.createServer((req, res) => {
  // 先交给 Vite 中间件处理模块请求、静态资源、HMR 客户端
  vite.middlewares(req, res, () => {
    renderPage(req, res).catch((error) => {
      vite.ssrFixStacktrace(error)
      console.error(error)
      res.statusCode = 500
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end(error.stack || String(error))
    })
  })
})

async function renderPage(req, res) {
  const url = req.originalUrl || req.url || '/'
  const html = await vite.transformIndexHtml(url, template)
  const { render } = await vite.ssrLoadModule('/src/entry-server.js')

  // SSR 只负责输出首屏 HTML；异步组件的 loader 在服务端被 await 后直接渲染
  const { appHtml, css } = await render(url)

  const page = html
    .replace('<!--app-css-->', `<style>${css}</style>`)
    .replace('<!--app-html-->', appHtml)

  res.statusCode = 200
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(page)
}

server.listen(port, '127.0.0.1', () => {
  console.log(`[hydrate-demo] SSR 服务已启动：http://127.0.0.1:${port}/`)
})
