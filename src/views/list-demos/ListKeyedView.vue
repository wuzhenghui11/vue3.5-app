<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 列表渲染：加上 :key（按身份复用 / 移动节点）</a-typography-title>

    <a-typography-paragraph>
      下面的 <code>v-for</code> 写了 <code>:key="item.id"</code>。Vue 会根据
      <b>key 的身份</b>来匹配新旧节点：数据项移动时，对应的组件实例 / DOM 节点会
      <b>被移动到新位置</b>，而不是原地复用。
    </a-typography-paragraph>

    <a-alert type="success" show-icon class="tip">
      <template #message>
        点击「反转 / 打乱 / 顶部插入 / 删除首项」后观察：每行的「备注」会
        <b>跟着它所属的数据项一起移动</b>，始终与正确的项对应 → 不会张冠李戴。
        这也是为什么列表渲染推荐始终提供稳定的 <code>:key</code>。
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
      <!-- 关键：用稳定的 item.id 作为 key -->
      <a-list-item v-for="item in items" :key="item.id">
        <DemoItem :item="item" />
      </a-list-item>
    </a-list>

    <a-typography-paragraph type="secondary">
      当前数据顺序：{{ items.map((i) => i.name).join(' → ') }}
    </a-typography-paragraph>
    <a-typography-paragraph>
      对比看：<RouterLink to="/list/in-place">不写 :key 的就地更新版本 →</RouterLink>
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
