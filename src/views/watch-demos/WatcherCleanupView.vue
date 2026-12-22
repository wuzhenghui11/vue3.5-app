<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 侦听器副作用清理</a-typography-title>

    <a-typography-paragraph>
      <code>watch</code> / <code>watchEffect</code> 的回调都能拿到一个
      <code>onCleanup</code> 注册函数。注册的清理逻辑会在两种时机执行：
      <b>① 侦听器下一次执行之前</b>；<b>② 侦听器被停止或组件卸载时</b>。
      典型用途：取消过期请求、清除定时器、解绑事件监听。
    </a-typography-paragraph>

    <a-card title="① watch + onCleanup：取消过期的异步请求" size="small" class="block">
      <p>
        当前关键词：<a-tag color="blue">{{ keyword }}</a-tag>
      </p>

      <div class="actions">
        <a-button
          v-for="word in quickWords"
          :key="word"
          :type="word === keyword ? 'primary' : 'default'"
          @click="keyword = word"
        >
          {{ word }}
        </a-button>
      </div>

      <p>
        请求结果：
        <a-tag :color="pending ? 'orange' : 'green'">
          {{ pending ? '请求中…' : result }}
        </a-tag>
        <span class="count">已清理 {{ cleanupCount }} 次</span>
      </p>

      <a-typography-paragraph type="secondary">
        连续快速点击不同关键词：每次切换都会先触发上一次的 onCleanup，
        未完成的请求被标记为过期，即使它稍后返回也不会写入结果。
      </a-typography-paragraph>
    </a-card>

    <a-card title="② watchEffect + onCleanup：清除定时器" size="small" class="block">
      <p>
        <a-switch v-model:checked="running" checked-children="运行" un-checked-children="停止" />
        <span class="count">已计时 {{ ticks }} 次</span>
      </p>

      <a-typography-paragraph type="secondary">
        关闭开关时 onCleanup 会清除 interval；再次开启从 0 重新计时，
        不会出现多个定时器叠加导致计数越来越快的问题。
      </a-typography-paragraph>
    </a-card>

    <a-card title="③ 手动 stop + onWatcherCleanup：停止时也会清理" size="small" class="block">
      <p>
        <code>source = {{ source }}</code>
        状态：<a-tag :color="stopped ? 'default' : 'green'">{{ stopped ? '已停止' : '侦听中' }}</a-tag>
      </p>

      <div class="actions">
        <a-button :disabled="stopped" @click="source++">source +1</a-button>
        <a-button danger :disabled="stopped" @click="stopManual">stop() 停止侦听</a-button>
        <a-button :disabled="!stopped" @click="restartManual">重新侦听</a-button>
      </div>

      <a-typography-paragraph type="secondary">
        这里用 Vue 3.5 的 <code>onWatcherCleanup()</code> 注册清理（与回调第三参
        <code>onCleanup</code> 在同步场景下等价）。点击 stop() 后修改 source 不再触发回调，
        但停止的瞬间会执行一次清理。
      </a-typography-paragraph>
    </a-card>

    <a-card title="④ 异步注册清理：参数 onCleanup vs onWatcherCleanup" size="small" class="block">
      <p>
        <a-radio-group v-model:value="cleanupMode">
          <a-radio value="param">用回调第三参 onCleanup</a-radio>
          <a-radio value="api">用 onWatcherCleanup()</a-radio>
        </a-radio-group>
      </p>

      <div class="actions">
        <a-button type="primary" @click="asyncSource++">
          触发异步回调（source +1）
        </a-button>
      </div>

      <p>
        当前 source：<a-tag>{{ asyncSource }}</a-tag>
      </p>

      <a-typography-paragraph type="secondary">
        两种写法都在 <code>await</code> 之后才注册清理。参数 <code>onCleanup</code>
        在创建时就与侦听器实例绑定，异步注册依然生效：再次触发时，上一次注册的清理会执行并出现在日志里。
        <code>onWatcherCleanup()</code> 依赖调用瞬间的「当前活跃侦听器」，<code>await</code>
        之后该上下文已结束，注册不会生效，控制台会出现 no active watcher 警告，再次触发也看不到清理日志。
      </a-typography-paragraph>
    </a-card>

    <a-card title="清理日志（最新在上）" size="small" class="block">
      <a-list size="small" bordered :data-source="logs" class="log-list">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
      <a-button class="clear" size="small" @click="logs = []">清空日志</a-button>
    </a-card>

    <a-card title="核心写法" size="small" class="block">
      <pre class="code">// 回调第三个参数就是「注册清理」的函数
watch(keyword, async (value, oldValue, onCleanup) => {
  let cancelled = false
  onCleanup(() => { cancelled = true })   // 下次执行前 / 停止时调用

  await request(value)
  if (cancelled) return                   // 过期请求，丢弃结果
  result.value = data
})

// watchEffect 的清理函数由回调参数提供
watchEffect((onCleanup) => {
  const timer = setInterval(tick, 300)
  onCleanup(() => clearInterval(timer))
})

// Vue 3.5 还可以在回调内用 onWatcherCleanup() 注册，效果相同
watch(source, () => {
  onWatcherCleanup(() => cleanup())
})</pre>
    </a-card>
  </div>
</template>

<script setup>
import { ref, watch, watchEffect, onWatcherCleanup } from 'vue'

// ---------------- 日志 ----------------
const logs = ref([])

function log(text) {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  logs.value.unshift(`${time} · ${text}`)
}

// ---------------- 场景一：取消过期请求 ----------------
const quickWords = ['vue', 'react', 'svelte', 'angular']
const keyword = ref('vue')
const result = ref('（等待请求）')
const pending = ref(false)
const cleanupCount = ref(0)

// 回调第三参 onCleanup：在下一次执行前、以及停止/卸载时调用
watch(keyword, async (value, _oldValue, onCleanup) => {
  let cancelled = false
  pending.value = true
  log(`发起请求：${value}`)

  onCleanup(() => {
    cancelled = true
    cleanupCount.value++
    log(`清理：取消「${value}」的过期请求`)
  })

  // 模拟 900ms 的网络请求
  await new Promise((resolve) => setTimeout(resolve, 900))
  if (cancelled) return // 已被清理，丢弃过期结果

  result.value = `「${value}」的搜索结果`
  pending.value = false
  log(`完成：${value}`)
})

// ---------------- 场景二：清除定时器 ----------------
const running = ref(false)
const ticks = ref(0)

// watchEffect 的清理函数由回调参数提供
watchEffect((onCleanup) => {
  if (!running.value) return

  ticks.value = 0
  const timer = setInterval(() => {
    ticks.value++
  }, 300)
  log('启动定时器')

  onCleanup(() => {
    clearInterval(timer)
    log('清理：清除定时器')
  })
})

// ---------------- 场景三：手动停止 ----------------
const source = ref(0)
const stopped = ref(false)
let stopHandle = null

function startManual() {
  stopped.value = false
  stopHandle = watch(source, () => {
    // 与回调第三参等价：Vue 3.5 的 onWatcherCleanup()
    onWatcherCleanup(() => log('清理：source 侦听器的副作用（重跑或停止时）'))
    log(`source 变化：${source.value}`)
  })
}

startManual()

function stopManual() {
  stopHandle?.()
  stopHandle = null
  stopped.value = true
  log('已停止 source 侦听器')
}

function restartManual() {
  if (stopHandle) return
  startManual()
  log('重新开始侦听 source')
}

// ---------------- 场景四：异步注册清理的差异 ----------------
const asyncSource = ref(0)
const cleanupMode = ref('param')

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

watch(asyncSource, async (value, _oldValue, onCleanup) => {
  log(`异步回调开始：source=${value}，等待 300ms`)
  await sleep(300)

  if (cleanupMode.value === 'param') {
    // 参数版：创建时已绑定到侦听器 effect，await 之后注册仍然有效
    onCleanup(() => log(`✅ 参数 onCleanup 执行（来自 source=${value}）`))
    log(`✅ 参数 onCleanup 已在 await 之后注册（source=${value}）`)
    return
  }

  // API 版：依赖调用时的 activeWatcher，await 之后已不存在，注册不会生效
  onWatcherCleanup(() => log(`（不应出现）onWatcherCleanup 执行（source=${value}）`))
  log(`⚠️ onWatcherCleanup 在 await 之后调用：未绑定到侦听器，本次清理未注册`)
})
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
}

.count {
  margin-left: 8px;
  color: @color-text-secondary;
}

.log-list {
  max-height: 220px;
  overflow-y: auto;
}

.clear {
  margin-top: 12px;
}

.code {
  padding: 12px;
  margin: 0;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.7;
  background: @color-bg-subtle;
  border-radius: @radius-md;
}
</style>
