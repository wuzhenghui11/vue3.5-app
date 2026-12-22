<template>
  <div class="panel">
    <h4 class="title">{{ title }}</h4>

    <ul class="list">
      <li
        v-for="item in todos"
        :key="item.id"
        class="item"
        :class="{ done: item.done }"
        @click="toggle(item)"
      >
        {{ item.done ? '✓' : '○' }} {{ item.text }}
      </li>
    </ul>

    <div class="row">
      <a-tag color="orange">内部点击：{{ count }} 次</a-tag>
      <a-button size="small" @click="count++">组件内部 +1</a-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  title: { type: String, default: '待办清单组件' },
})

// 组件内部状态：用来观察切换时组件是否被销毁重建
const count = ref(0)

const todos = ref([
  { id: 1, text: '学习 :is 基础用法', done: true },
  { id: 2, text: '对比 v-if 与动态组件', done: false },
  { id: 3, text: '注意 KeepAlive 缓存', done: false },
])

function toggle(item) {
  item.done = !item.done
}
</script>

<style lang="less" scoped>
.panel {
  padding: 16px;
  background: #fff7e6;
  border: 1px solid #ffd591;
  border-radius: @radius-lg;
}

.title {
  margin: 0 0 12px;
}

.list {
  padding: 0;
  margin: 0 0 12px;
  list-style: none;
}

.item {
  padding: 6px 8px;
  cursor: pointer;
  border-radius: 4px;
}

.item:hover {
  background: #fff1d6;
}

.done {
  color: @color-text-secondary;
  text-decoration: line-through;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
</style>
