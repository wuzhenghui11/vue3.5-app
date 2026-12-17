<template>
  <div class="demo">
    <h2>Demo · 列表渲染：就地更新策略（不写 :key）</h2>

    <p class="lead">
      下面的 <code>v-for</code> <b>故意没有写 :key</b>。此时 Vue 采用默认的
      <b>就地更新（in-place patch）</b>：按索引复用同位置的组件实例 / DOM 节点，
      只更新它们的数据（props），而<b>不移动</b>节点。
    </p>

    <p class="tip">
      每行的「备注」输入框是 <code>DemoItem</code> 的<b>组件内部状态</b>。
      点击「反转 / 打乱 / 顶部插入 / 删除首项」后观察：备注会停留在<b>原来的屏幕位置</b>，
      不会跟着它所属的数据项一起移动 → 出现「备注张冠李戴」。
    </p>

    <div class="actions">
      <button @click="reverse">反转</button>
      <button @click="shuffle">打乱</button>
      <button @click="insertTop">顶部插入</button>
      <button @click="removeFirst">删除首项</button>
      <button @click="reset">重置</button>
    </div>

    <ul class="list">
      <!-- 关键：不写 :key，触发 Vue 默认的就地更新策略 -->
      <!-- eslint-disable-next-line vue/require-v-for-key -->
      <li v-for="item in items">
        <DemoItem :item="item" />
      </li>
    </ul>

    <p class="current">当前数据顺序：{{ items.map((i) => i.name).join(' → ') }}</p>
    <p class="compare">
      对比看：<RouterLink to="/list/keyed">加上 :key 的版本 →</RouterLink>
    </p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import DemoItem from '../../components/list-demos/DemoItem.vue'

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

<style scoped>
.demo {
  max-width: 640px;
  margin: 0 auto;
  padding: 24px;
  line-height: 1.8;
}
.demo h2 {
  margin: 0 0 12px;
}
.demo .lead {
  color: #333;
}
.demo .tip {
  background: #fff8e6;
  border: 1px solid #ffe0a0;
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 13px;
}
.demo .actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin: 16px 0;
}
.demo .actions button {
  padding: 6px 14px;
  cursor: pointer;
}
.demo .list {
  list-style: none;
  padding: 0;
  margin: 0 0 12px;
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 8px 12px;
}
.demo .current {
  font-size: 13px;
  color: #666;
}
.demo .compare {
  font-size: 13px;
}
.demo code {
  background: #f5f5f5;
  padding: 1px 4px;
  border-radius: 3px;
}
</style>
