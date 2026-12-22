<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 侦听器回调的触发时机</a-typography-title>

    <a-typography-paragraph>
      同一个 <code>count</code> 上挂三个侦听器，分别使用
      <code>flush: 'pre'</code>（默认）、<code>flush: 'post'</code>、<code>flush: 'sync'</code>。
      回调里会读取页面上真实的 DOM 文本，因此可以直接看出「回调执行时 DOM 是否已更新」，
      以及「同一 tick 内连续修改会触发几次」。
    </a-typography-paragraph>

    <a-card title="操作区" size="small" class="block">
      <div class="dom">
        页面上显示的 count：
        <b ref="displayRef" class="dom-value">{{ count }}</b>
      </div>

      <div class="actions">
        <a-button type="primary" @click="count++">count + 1</a-button>
        <a-button @click="burst">连续修改 3 次（同一 tick）</a-button>
        <a-button @click="logs = []">清空日志</a-button>
      </div>

      <a-typography-paragraph type="secondary">
        「连续修改 3 次」是在一次点击里执行 <code>count++</code> 三次：
        sync 会立即触发 3 次，pre / post 会被合并成 1 次（拿到最终值）。
      </a-typography-paragraph>
    </a-card>

    <a-card :title="`触发日志（共 ${logs.length} 条，最新在上）`" size="small" class="block">
      <a-list size="small" bordered :data-source="logs" class="log-list">
        <template #renderItem="{ item }">
          <a-list-item>
            <span class="time">{{ item.time }}</span>
            <a-tag :color="item.color">{{ item.label }}</a-tag>
            <span>{{ item.text }}</span>
          </a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-card title="三种时机的区别" size="small" class="block">
      <a-list size="small" :data-source="modeRows">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-tag :color="item.color">{{ item.mode }}</a-tag>
            <span>{{ item.desc }}</span>
          </a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-card title="核心写法" size="small" class="block">
      <pre class="code">// 默认 flush: 'pre' —— 组件更新前执行，同 tick 内多次修改只触发一次
watch(count, (value) => {
  // 此时 DOM 还是旧值
}, { flush: 'pre' })

// 组件更新后执行，DOM 已是最新值
watch(count, (value) => {
  // 可安全读取 DOM
}, { flush: 'post' })

// 源一变就同步执行，不合并；同一 tick 改 3 次会触发 3 次
watch(count, (value) => {}, { flush: 'sync' })</pre>
    </a-card>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const count = ref(0)
const displayRef = ref(null)
const logs = ref([])
let logId = 0

function log(label, color, text) {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  logs.value.unshift({ id: logId++, time, label, color, text })
}

function readDom() {
  return displayRef.value?.textContent ?? '(尚未渲染)'
}

// ① 默认 flush: 'pre' —— 组件 DOM 更新前执行
watch(
  count,
  (value) => {
    log('pre', 'blue', `count=${value}，此刻 DOM 显示=${readDom()}`)
  },
  { flush: 'pre' },
)

// ② flush: 'post' —— 组件 DOM 更新后执行
watch(
  count,
  (value) => {
    log('post', 'green', `count=${value}，此刻 DOM 显示=${readDom()}`)
  },
  { flush: 'post' },
)

// ③ flush: 'sync' —— 源变化后立即同步执行，不合并
watch(
  count,
  (value) => {
    log('sync', 'orange', `count=${value}，此刻 DOM 显示=${readDom()}`)
  },
  { flush: 'sync' },
)

// 同一 tick 内连续修改三次
function burst() {
  count.value++
  count.value++
  count.value++
}

const modeRows = [
  {
    mode: 'pre（默认）',
    color: 'blue',
    desc: '组件更新前执行；同一 tick 内多次修改会合并，只触发一次，此时 DOM 仍是旧值。',
  },
  {
    mode: 'post',
    color: 'green',
    desc: '组件更新后执行；DOM 已是最新值，适合读取布局或操作子组件。',
  },
  {
    mode: 'sync',
    color: 'orange',
    desc: '数据一变立即同步执行，不合并；连续修改会触发多次，注意性能开销。',
  },
]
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

.dom {
  padding: 12px;
  margin-bottom: 12px;
  background: @color-bg-subtle;
  border-radius: @radius-md;
}

.dom-value {
  color: #1677ff;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
}

.log-list {
  max-height: 260px;
  overflow-y: auto;
}

.time {
  margin-right: 8px;
  color: @color-text-secondary;
  font-variant-numeric: tabular-nums;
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
