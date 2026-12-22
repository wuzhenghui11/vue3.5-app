<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 列表渲染：就地更新策略（不写 :key）</a-typography-title>

    <a-typography-paragraph>
      下面的 <code>v-for</code> <b>故意没有写 :key</b>。此时 Vue 采用默认的
      <b>就地更新（in-place patch）</b>：按索引复用同位置的组件实例 / DOM 节点，
      只更新它们的数据（props），而<b>不移动</b>节点。
    </a-typography-paragraph>

    <a-alert type="warning" show-icon class="tip">
      <template #message>
        每行的「备注」输入框是 <code>DemoItem</code> 的<b>组件内部状态</b>。
        点击「反转 / 打乱 / 顶部插入 / 删除首项」后观察：备注会停留在<b>原来的屏幕位置</b>，
        不会跟着它所属的数据项一起移动 → 出现「备注张冠李戴」。
      </template>
    </a-alert>

    <div class="actions">
      <a-button @click="reverse">反转</a-button>
      <a-button @click="shuffle">打乱</a-button>
      <a-button @click="insertTop">顶部插入</a-button>
      <a-button @click="removeFirst">删除首项</a-button>
      <a-button @click="reset">重置</a-button>
    </div>

    <a-list bordered>
      <!-- 关键：不写 :key，触发 Vue 默认的就地更新策略 -->
      <!-- eslint-disable-next-line vue/require-v-for-key, vue/valid-v-for -->
      <a-list-item v-for="item in items">
        <DemoItem :item="item" />
      </a-list-item>
    </a-list>

    <a-typography-paragraph type="secondary">
      当前数据顺序：{{ items.map((i) => i.name).join(' → ') }}
    </a-typography-paragraph>
    <a-typography-paragraph>
      对比看：<RouterLink to="/list/keyed">加上 :key 的版本 →</RouterLink>
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import DemoItem from '@/components/list-demos/DemoItem.vue'

let seed = 100
const makeItems = () => [
  { id: 1, name: '甲' },
  { id: 2, name: '乙' },
  { id: 3, name: '丙' },
]
const items = ref(makeItems())

function reverse() {
  items.value = [...items.value].reverse()
}
function shuffle() {
  const arr = [...items.value]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  items.value = arr
}
function insertTop() {
  seed++
  items.value = [{ id: seed, name: `新${seed}` }, ...items.value]
}
function removeFirst() {
  items.value = items.value.slice(1)
}
function reset() {
  seed = 100
  items.value = makeItems()
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
.actions {
  /* 用块级 flex 承载按钮，避免 inline-flex 行内盒与下方列表边框重叠 */
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}
.tip {
  margin: 12px 0;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
</style>
