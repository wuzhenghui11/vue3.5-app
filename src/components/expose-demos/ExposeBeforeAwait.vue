<template>
  <div class="child">
    子组件（defineExpose 在 await 之前）· count = {{ count }}
  </div>
</template>

<script setup>
import { ref } from 'vue'

const count = ref(0)

function add() {
  count.value++
  return count.value
}

// ✅ 正确：在任何 await 之前暴露
defineExpose({ count, add })

// 顶层 await：整个 setup 变成异步
await new Promise((resolve) => setTimeout(resolve, 600))
</script>

<style lang="less" scoped>
.child {
  padding: 8px 12px;
  margin-bottom: 12px;
  color: #389e0d;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: @radius-md;
}
</style>
