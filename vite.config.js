import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import { pageSourcesPlugin } from './vite-plugins/source-links.js'
import { pluginTest } from './vite-plugins/plugin-test.js'

// 全局 Less 变量 / 混入定义：自动注入到每个 Less 编译单元（SFC 的 style 块和 .less 文件）
const lessGlobalsPath = fileURLToPath(
  new URL('./src/assets/less/variables.less', import.meta.url),
).replace(/\\/g, '/')

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    pageSourcesPlugin(),
    vue(),
    vueJsx(),
    vueDevTools(),
    pluginTest(),
  ],
  css: {
    // Vite 内置 Less 预处理：安装 less 后即识别 <style lang="less"> 与 .less 文件
    preprocessorOptions: {
      less: {
        // (reference) 只引入变量与混入定义，不额外输出 CSS；
        // 用绝对路径避免不同目录 SFC 的相对路径解析差异
        additionalData: `@import (reference) "${lessGlobalsPath}";\n`,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
