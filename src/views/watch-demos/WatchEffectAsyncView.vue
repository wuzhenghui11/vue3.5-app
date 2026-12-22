<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · watchEffect 异步回调的依赖追踪边界</a-typography-title>

    <a-typography-paragraph>
      <code>watchEffect</code> 只在回调<b>同步执行期间</b>追踪依赖。
      回调里一旦出现 <code>await</code>，<b>await 之后</b>访问的响应式属性
      <b>不会</b>被追踪——它们之后再变化，回调不会重新执行。
    </a-typography-paragraph>

    <a-card title="① 错误写法（常见踩坑）" size="small" class="block">
      <p>
        <code>syncDep = {{ syncDep }}</code>
        <code class="dep">asyncDep = {{ asyncDep }}</code>
      </p>
      <a-space wrap>
        <a-button type="primary" @click="syncDep++">syncDep +1（await 之前读取）</a-button>
        <a-button @click="asyncDep++">asyncDep +1（await 之后读取）</a-button>
      </a-space>
      <a-alert
        class="note"
        type="info"
        show-icon
        message="操作预期：点「syncDep +1」→ 回调重新执行（日志 +1）；点「asyncDep +1」→ 日志不增加，因为它在 await 之后才被读取，没有进入依赖集合。"
      />
    </a-card>

    <a-card title="② 修复写法：把 await 后要用到的依赖提前读取" size="small" class="block">
      <p>
        <a-checkbox v-model:checked="fixed">
          启用修复版（先同步读取 <code>asyncDep</code>，再 <code>await</code>）
        </a-checkbox>
      </p>
      <a-alert
        class="note"
        type="info"
        show-icon
        message="勾选后再点「asyncDep +1」→ 回调会重新执行。修复手段可以是：提前读取依赖、或用 watch 显式声明依赖源。"
      />
    </a-card>

    <a-card :title="`执行日志（回调已执行 ${logs.length} 次）`" size="small" class="block">
      <a-list size="small" bordered :data-source="logs" class="log-list">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
      <a-button class="clear" size="small" @click="logs = []">清空日志</a-button>
    </a-card>

    <a-card title="对照代码" size="small" class="block">
      <pre class="code">// ❌ 错误：await 之后读取的依赖不会被追踪
watchEffect(async () => {
  console.log(syncDep.value)     // 同步期间访问 → 被追踪
  await sleep(400)
  console.log(asyncDep.value)    // await 之后访问 → 不被追踪！
})

// ✅ 修复：await 之前先把依赖读完
watchEffect(async () => {
  const a = asyncDep.value       // 同步期间访问 → 被追踪
  await sleep(400)
  console.log(a)
})</pre>
    </a-card>
  </div>
</template>

<script setup>
import { ref, watchEffect, watch } from 'vue'

const syncDep = ref(0)
const asyncDep = ref(0)

// 是否启用「提前读取依赖」的修复写法
const fixed = ref(false)

const logs = ref([])

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

let stop = null
let execId = 0
let generation = 0

function setup() {
  // 切换写法时先停掉上一个 watchEffect，避免两条同时记日志
  stop?.()
  logs.value = []
  // 代数标记：stop 无法取消已进入 await 的旧回调，用代数丢弃残留执行
  const gen = ++generation

  if (!fixed.value) {
    // ❌ 错误写法：asyncDep 在 await 之后才被访问，不会被追踪
    stop = watchEffect(async () => {
      const s = syncDep.value // 同步执行期间 → 进入依赖集合
      await sleep(400)
      const a = asyncDep.value // 已过 await → 不进入依赖集合
      if (gen !== generation) return
      logs.value.push(`#${++execId} 执行：syncDep=${s}，await 后读到 asyncDep=${a}`)
    })
  } else {
    // ✅ 修复写法：await 之前先同步读取 asyncDep
    stop = watchEffect(async () => {
      const s = syncDep.value
      const a = asyncDep.value // 提前到 await 前 → 同样被追踪
      await sleep(400)
      if (gen !== generation) return
      logs.value.push(`#${++execId} 执行：syncDep=${s}，asyncDep=${a}（提前读取）`)
    })
  }
}

// 切换模式时重建 watchEffect
watch(fixed, setup)

// 初始建立
setup()
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}

.demo {
.block {
  margin-bottom: 16px;
}
.dep {
  margin-left: 24px;
}
.note {
  margin-top: 12px;
}
.log-list {
  font-family: ui-monospace, monospace;
  font-size: 13px;
  max-height: 200px;
  overflow-y: auto;
}
.clear {
  margin-top: 8px;
}
.code {
  background: @color-bg-muted;
  padding: 12px;
  border-radius: @radius-md;
  font-size: 13px;
  overflow-x: auto;
  margin: 0;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
}
</style>
