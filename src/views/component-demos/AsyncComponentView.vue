<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：异步组件懒加载</a-typography-title>
    <a-typography-paragraph>
      使用 <code>defineAsyncComponent</code> + 动态 <code>import()</code>
      声明异步组件。声明本身不会执行加载器，只有组件真正被渲染时才会请求独立资源。
    </a-typography-paragraph>

    <a-card title="① 点击后加载目标组件" size="small" class="block">
      <div class="toolbar">
        <a-switch
          v-model:checked="failNextLoad"
          class="fail-switch"
          :disabled="status === 'loading' || status === 'loaded'"
          checked-children="本次将失败"
          un-checked-children="模拟下次失败"
        />
        <span class="switch-tip">打开后点击加载，可验证错误提示与重试；失败后开关会自动复位。</span>
      </div>

      <div class="load-stage">
        <div v-if="!hasStarted" class="idle-placeholder">
          <span class="idle-dot" aria-hidden="true"></span>
          <strong>AsyncPanel 尚未开始加载</strong>
          <p>此时加载器调用次数为 0，Network 中也不会出现 AsyncPanel 的资源请求。</p>
        </div>

        <!-- key 变化会销毁失败的异步包装器并重新挂载，从而执行一次新的 loader -->
        <LazyPanel v-if="hasStarted" :key="attempt" />
      </div>

      <div class="footer">
        <div class="actions">
          <a-button v-if="status === 'idle'" type="primary" @click="startLoad">
            加载组件
          </a-button>
          <a-button v-else-if="status === 'loading'" type="primary" loading disabled>
            正在加载
          </a-button>
          <a-tag v-else-if="status === 'loaded'" color="success">
            加载完成，「加载组件」按钮已隐藏
          </a-tag>
          <a-tag v-else color="error">加载失败，请在错误提示中点击「重新加载」</a-tag>
        </div>

        <div class="request-meta">
          <a-tag color="blue">loader 调用：{{ loaderCount }} 次</a-tag>
          <span>{{ lastEvent }}</span>
        </div>
      </div>
    </a-card>

    <a-card title="② 核心写法" size="small" class="block">
      <pre class="code">const AsyncPanel = defineAsyncComponent({
  // 只有异步组件被渲染时，loader 才会执行并请求独立 chunk
  loader: () =&gt; import('@/components/async-demos/AsyncPanel.vue'),
  loadingComponent: AsyncLoadingState, // 加载中反馈
  errorComponent: AsyncErrorState,     // 加载失败反馈
  delay: 0,                            // 立即显示 loading，不等默认 200ms
  timeout: 10000,                      // 超时判定为失败
})

// 失败后通过 key 重新挂载异步包装器，再次执行 loader
function retry() {
  attempt.value += 1
}</pre>
    </a-card>

    <a-card title="③ 验证要点" size="small" class="block">
      <a-list size="small" :data-source="notes">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>
  </div>
</template>

<script setup>
import { defineAsyncComponent, h, ref } from 'vue'
import AsyncLoadingState from '@/components/async-demos/AsyncLoadingState.vue'
import AsyncErrorState from '@/components/async-demos/AsyncErrorState.vue'

const MIN_LOADING_MS = 600

const status = ref('idle')
const hasStarted = ref(false)
const failNextLoad = ref(false)
const attempt = ref(0)
const loaderCount = ref(0)
const lastEvent = ref('等待点击「加载组件」。')

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

// 动态 import() 写在函数内部：定义异步组件时不执行，点击或重试时才执行
function loadAsyncPanel() {
  loaderCount.value += 1
  status.value = 'loading'
  lastEvent.value = `第 ${loaderCount.value} 次加载：动态 import() 已调用。`
  console.info(`[AsyncDemo] 第 ${loaderCount.value} 次执行 loader，开始请求 AsyncPanel。`)

  const shouldFail = failNextLoad.value
  // “下次失败”只生效一次，失败后可直接点击重试
  failNextLoad.value = false

  const request = shouldFail
    ? Promise.reject(new Error('模拟网络异常：AsyncPanel chunk 加载失败。'))
    : import('@/components/async-demos/AsyncPanel.vue')

  // 本地 chunk 往往瞬间返回；保留最短 loading 展示时间，便于观察过渡状态。
  // request 已立即执行，因此额外等待不会推迟资源请求。
  return Promise.all([request, wait(MIN_LOADING_MS)])
    .then(([module]) => {
      status.value = 'loaded'
      lastEvent.value = `第 ${loaderCount.value} 次加载成功，AsyncPanel 已渲染。`
      console.info('[AsyncDemo] AsyncPanel 资源加载成功。')
      return module
    })
    .catch((error) => {
      status.value = 'error'
      lastEvent.value = `第 ${loaderCount.value} 次加载失败，可点击「重新加载」。`
      throw error
    })
}

function retryLoad() {
  attempt.value += 1
  status.value = 'loading'
  lastEvent.value = '正在重新挂载异步组件并再次执行 loader。'
}

// Vue 传给 errorComponent 的只有 error；用函数式组件把重试回调闭包传给展示组件。
const AsyncError = (props) =>
  h(AsyncErrorState, {
    error: props.error,
    onRetry: retryLoad,
  })

const LazyPanel = defineAsyncComponent({
  loader: loadAsyncPanel,
  loadingComponent: AsyncLoadingState,
  errorComponent: AsyncError,
  delay: 0,
  timeout: 10000,
})

function startLoad() {
  if (status.value !== 'idle') return
  hasStarted.value = true
  attempt.value += 1
}

const notes = [
  '初始只渲染占位区域，LazyPanel 尚未挂载，因此不会执行 loader；Network 中没有目标组件请求，loader 调用次数为 0。',
  '点击「加载组件」后 loader 立即执行，动态 import() 开始请求 AsyncPanel；loadingComponent 显示加载动画，成功后替换为真实组件并隐藏触发按钮。',
  '打开「模拟下次失败」再加载，可看到友好的错误提示。点击错误区域中的「重新加载」会通过新的 key 重挂载异步包装器，再次请求资源。',
  '生产构建会为 AsyncPanel 生成独立 JS/CSS chunk；它仍可能出现在构建产物中，但不会进入页面主包，也不会在初始访问时下载。',
  '这是组件级懒加载；路由 component: () => import(...) 则是路由级懒加载，两者都利用动态 import() 实现按需资源加载。',
]
</script>

<style lang="less" scoped>
.demo {
  max-width: 900px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px dashed @demo-border;
}

.switch-tip {
  font-size: 12px;
  line-height: 1.6;
  color: @color-text-secondary;
}

.load-stage {
  min-height: 230px;
}

.idle-placeholder {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 210px;
  padding: 24px;
  text-align: center;
  background: @color-bg-subtle;
  border: 1px dashed @color-border-light;
  border-radius: @radius-lg;
}

.idle-dot {
  width: 10px;
  height: 10px;
  background: #bfbfbf;
  border-radius: 50%;
  box-shadow: 0 0 0 6px rgb(191 191 191 / 14%);
}

.idle-placeholder strong {
  margin-top: 6px;
  font-size: 14px;
}

.idle-placeholder p {
  max-width: 520px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  color: @color-text-secondary;
}

.footer {
  padding-top: 14px;
  margin-top: 14px;
  border-top: 1px solid @color-border-light;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.request-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 12px;
  font-size: 12px;
  color: @color-text-secondary;
}

.code {
  padding: 12px;
  margin: 0;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.75;
  background: @color-bg-muted;
  border-radius: @radius-md;
}

@media (max-width: 720px) {
  .demo {
    padding: 12px;
  }
}
</style>
