<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组合式函数：业务逻辑封装 useAsyncData</a-typography-title>

    <a-typography-paragraph>
      场景类型：<b>业务逻辑封装类</b>。<code>useAsyncData</code> 把异步请求中重复出现的
      loading / error / data / 重试 / 竞态 / 卸载取消等逻辑统一封装，组件只需要提供
      <code>fetcher</code> 并渲染状态即可。
    </a-typography-paragraph>

    <a-card title="① 实时效果：订单查询（加载态、失败重试、竞态防护）" size="small" class="block">
      <div class="toolbar">
        <a-input
          v-model:value="keyword"
          class="keyword-input"
          placeholder="按商品名 / 分类筛选，例如：耳机"
          allow-clear
          data-order-keyword
        />
        <a-button type="primary" :loading="loading" data-order-run @click="run()">加载订单</a-button>
        <a-button :disabled="status === 'idle'" data-order-refresh @click="refresh()">
          刷新（复用上次参数）
        </a-button>
        <a-button :disabled="!loading" data-order-cancel @click="cancelRequest">取消请求</a-button>
        <a-button data-order-reset @click="resetRequest">重置</a-button>
      </div>

      <div class="toolbar">
        <a-switch
          v-model:checked="shouldFail"
          checked-children="模拟失败"
          un-checked-children="正常返回"
          data-order-fail
        />
        <span class="quick-label">快速切换关键词（连续点击观察竞态丢弃旧结果）：</span>
        <a-button
          v-for="word in quickWords"
          :key="word"
          size="small"
          :data-order-quick="word"
          @click="runWith(word)"
        >
          {{ word }}
        </a-button>
      </div>

      <div class="status-row">
        <span>请求状态：</span>
        <a-tag :color="statusMeta.color" data-order-status>{{ statusMeta.label }}</a-tag>
        <span class="status-tip">最近一次操作：{{ lastAction }}</span>
      </div>

      <a-alert
        v-if="error"
        type="error"
        show-icon
        class="error-alert"
        data-order-error
        :message="`请求失败：${error.message}`"
        description="可以把上方开关切回「正常返回」后点击重试，验证 refresh() 会复用上一次的请求参数。"
      >
        <template #action>
          <a-button size="small" danger data-order-retry @click="refresh()">重试</a-button>
        </template>
      </a-alert>

      <template v-else>
        <a-list v-if="data.length" :data-source="data" size="small" bordered data-order-list>
          <template #renderItem="{ item }">
            <a-list-item :data-order-item="item.id">
              <span>{{ item.title }}</span>
              <a-tag>{{ item.category }}</a-tag>
            </a-list-item>
          </template>
        </a-list>
        <a-empty v-else :description="emptyDescription" data-order-empty />
      </template>

      <p class="hint">
        右侧日志记录请求生命周期：连续快速点击关键词时会发出多个请求，只有最后一次的结果会写入列表，
        旧请求会被 <code>AbortController</code> 中止并丢弃。
      </p>
      <ul class="log-list" data-order-logs>
        <li v-for="log in logs" :key="log.id">{{ log.at }} · {{ log.text }}</li>
      </ul>
    </a-card>

    <a-card title="② 组合式函数核心实现" size="small" class="block">
      <pre class="code-block">{{ coreCode }}</pre>
    </a-card>

    <a-card title="③ 组件内调用示例" size="small" class="block">
      <pre class="code-block">{{ usageCode }}</pre>
    </a-card>

    <a-card title="④ 功能说明、适用场景与注意事项" size="small" class="block">
      <ul class="notes">
        <li>
          <b>功能边界：</b>只负责“请求状态机 + 竞态/取消/重试”，不绑定具体请求库；<code>fetcher</code>
          可以基于 fetch、axios 或任意返回 Promise 的函数。
        </li>
        <li>
          <b>适用场景：</b>列表查询、详情加载、提交类操作的表单状态管理，以及需要失败重试与加载态统一处理的页面。
        </li>
        <li>
          <b>状态说明：</b><code>status</code> 取值为
          <code>idle / pending / success / error</code>，由 <code>loading</code>、
          <code>error</code>、<code>hasLoaded</code> 通过 <code>computed</code> 派生。
        </li>
        <li>
          <b>竞态防护：</b>每次 <code>execute</code> / <code>cancel</code> 都会递增请求序号并调用
          <code>abort()</code>；结果返回时序号不一致则直接丢弃，慢请求不会覆盖新数据。
        </li>
        <li>
          <b>错误与清理：</b>同步与异步异常都会转换为 <code>Error</code> 并写入 <code>error</code>，
          不会产生未捕获异常；组件卸载时通过 <code>onScopeDispose</code> 自动中止在途请求。
        </li>
      </ul>
    </a-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAsyncData } from '@/composables/useAsyncData'

const ORDERS = [
  { id: 1, title: '无线降噪耳机', category: '数码' },
  { id: 2, title: '机械键盘', category: '数码' },
  { id: 3, title: '人体工学椅', category: '家居' },
  { id: 4, title: '桌面台灯', category: '家居' },
  { id: 5, title: '便携充电宝', category: '数码' },
  { id: 6, title: '保温杯', category: '日用' },
]
const quickWords = ['耳机', '键盘', '家居', '不存在的商品']

const STATUS_META = {
  idle: { label: '等待请求', color: 'default' },
  pending: { label: '请求中', color: 'processing' },
  success: { label: '请求成功', color: 'success' },
  error: { label: '请求失败', color: 'error' },
}

const keyword = ref('')
const shouldFail = ref(false)
const lastAction = ref('暂无')
const logs = ref([])
let logId = 0

function pushLog(text) {
  logs.value.unshift({
    id: ++logId,
    text,
    at: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
  })
  if (logs.value.length > 6) logs.value.pop()
}

/** 模拟带取消能力的延时，信号触发时立即 reject，便于演示取消与竞态 */
function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        const error = new Error('请求已取消')
        error.name = 'AbortError'
        reject(error)
      },
      { once: true },
    )
  })
}

/**
 * 模拟后端查询接口。
 * 第一个参数是 useAsyncData 注入的上下文，这里是组件内调用示例所需的业务参数。
 */
async function fetchOrders(context, searchText = '') {
  const { signal, attempt } = context
  const fail = shouldFail.value // 以请求发起时的开关状态为准
  // 用关键词长度模拟不同耗时的接口，连续点击时更容易观察旧请求被丢弃
  const delay = 300 + searchText.length * 260 + (attempt % 2) * 90
  pushLog(`第 ${attempt} 次请求已发出：${searchText || '全部'}`)

  try {
    await wait(delay, signal)
  } catch (error) {
    if (error.name === 'AbortError') pushLog(`第 ${attempt} 次请求被取消 / 过期，结果已忽略`)
    throw error
  }

  if (fail) throw new Error('服务暂时不可用（模拟失败）')

  const kw = searchText.trim()
  return ORDERS.filter(
    (order) => !kw || order.title.includes(kw) || order.category.includes(kw),
  )
}

const { data, error, loading, status, execute, refresh, cancel, reset } = useAsyncData(
  fetchOrders,
  {
    initialData: [],
    onSuccess: (list) => pushLog(`请求成功，返回 ${list.length} 条数据`),
    onError: (err) => pushLog(`请求失败：${err.message}`),
  },
)

const statusMeta = computed(() => STATUS_META[status.value] ?? STATUS_META.idle)

const emptyDescription = computed(() => {
  if (loading.value) return '请求中…'
  if (status.value === 'idle') return '点击「加载订单」开始请求'
  return '没有匹配的订单'
})

async function run() {
  lastAction.value = `加载订单（关键词：${keyword.value.trim() || '全部'}）`
  await execute(keyword.value)
}

async function runWith(word) {
  keyword.value = word
  lastAction.value = `快速切换关键词：${word}`
  await execute(word)
}

function cancelRequest() {
  cancel()
  lastAction.value = '手动取消请求'
  pushLog('用户手动取消当前请求')
}

function resetRequest() {
  reset()
  lastAction.value = '重置请求状态'
  pushLog('状态已重置为初始值')
}

const coreCode = `import { computed, getCurrentScope, onScopeDispose, ref, shallowRef } from 'vue'

export function useAsyncData(fetcher, options = {}) {
  if (typeof fetcher !== 'function') {
    throw new TypeError('[useAsyncData] 第一个参数 fetcher 必须是返回 Promise 的函数')
  }
  const { initialData = null, onSuccess, onError } = options ?? {}

  const data = shallowRef(initialData)
  const error = ref(null)
  const loading = ref(false)
  const hasLoaded = ref(false)

  let requestSeq = 0        // 请求序号：只有最新一次请求的结果允许写入状态
  let controller = null     // 当前请求的 AbortController
  let lastArgs = []         // 最近一次 execute 的参数，供 refresh 复用

  const status = computed(() => {
    if (loading.value) return 'pending'
    if (error.value) return 'error'
    return hasLoaded.value ? 'success' : 'idle'
  })

  async function execute(...args) {
    const currentSeq = ++requestSeq
    controller?.abort()
    controller = typeof AbortController === 'function' ? new AbortController() : null
    lastArgs = args
    loading.value = true
    error.value = null

    try {
      const result = await fetcher({ signal: controller?.signal, attempt: currentSeq, args }, ...args)
      if (currentSeq !== requestSeq) return undefined   // 过期结果直接丢弃
      data.value = result
      hasLoaded.value = true
      onSuccess?.(result)
      return result
    } catch (err) {
      if (currentSeq !== requestSeq) return undefined   // 取消 / 被新请求取代，静默忽略
      error.value = err instanceof Error ? err : new Error(String(err))
      onError?.(error.value)
      return undefined
    } finally {
      if (currentSeq === requestSeq) loading.value = false
    }
  }

  function refresh() {
    return execute(...lastArgs)
  }

  function cancel() {
    if (!loading.value) return
    requestSeq += 1
    controller?.abort()
    controller = null
    loading.value = false
  }

  function reset() {
    cancel()
    data.value = initialData
    error.value = null
    hasLoaded.value = false
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      requestSeq += 1
      controller?.abort()
    })
  }

  return { data, error, loading, status, execute, refresh, cancel, reset }
}`

const usageCode = `<script setup>
import { computed, ref } from 'vue'
import { useAsyncData } from '@/composables/useAsyncData'

const keyword = ref('')

// fetcher 第一个参数是上下文（signal / attempt / args），其余参数为 execute 透传的参数
async function fetchOrders({ signal }, searchText = '') {
  const response = await fetch(\`/api/orders?keyword=\${encodeURIComponent(searchText)}\`, { signal })
  if (!response.ok) throw new Error('请求失败')
  return response.json()
}

const { data, error, loading, status, execute, refresh, cancel, reset } = useAsyncData(
  fetchOrders,
  { initialData: [] },
)

const run = () => execute(keyword.value)
${'<'}/script>

<template>
  <a-button :loading="loading" @click="run">加载订单</a-button>
  <a-button :disabled="!loading" @click="cancel">取消</a-button>
  <a-button @click="refresh()">重试 / 刷新</a-button>

  <a-alert v-if="error" type="error" :message="error.message" />
  <ul v-else-if="status === 'success'">
    <li v-for="item in data" :key="item.id">{{ item.title }}</li>
  </ul>
  <p v-else-if="loading">加载中…</p>
</template>`
</script>

<style lang="less" scoped>
.demo {
  max-width: 980px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  align-items: center;
  margin-bottom: 12px;
}

.keyword-input {
  width: 240px;
}

.quick-label {
  font-size: 12px;
  color: @color-text-secondary;
}

.status-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 12px;
  font-size: 13px;
  background: @color-bg-subtle;
  border-radius: @radius-md;
}

.status-tip {
  color: @color-text-secondary;
}

.error-alert {
  margin-bottom: 12px;
}

.hint {
  margin: 12px 0 6px;
  font-size: 13px;
  color: @color-text-secondary;
}

.log-list {
  padding-left: 18px;
  margin: 0;
  font-size: 12px;
  line-height: 1.8;
  color: @color-text-secondary;
}

.code-block {
  padding: 12px 14px;
  margin: 0;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.75;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.notes {
  padding-left: 18px;
  margin: 0;
  line-height: 1.8;
}

.notes li + li {
  margin-top: 6px;
}
</style>
