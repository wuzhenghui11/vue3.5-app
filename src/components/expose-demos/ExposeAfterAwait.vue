<template>
  <div class="child">
    子组件（defineExpose 在 await 之后）· count = {{ count }}
  </div>
</template>

<script setup>
import { ref } from 'vue'

const count = ref(0)

function add() {
  count.value++
  return count.value
}

// 顶层 await：整个 setup 变成异步
await new Promise((resolve) => setTimeout(resolve, 600))

// ❌ 错误：await 之后才暴露，父组件访问不到
// 这里故意保留错误写法用于演示，关闭对应 lint 规则
// eslint-disable-next-line vue/no-expose-after-await
defineExpose({ count, add })
</script>

<style lang="less" scoped>
.child {
  padding: 8px 12px;
  margin-bottom: 12px;
  color: #cf1322;
  background: #fff1f0;
  border: 1px solid #ffa39e;
  border-radius: @radius-md;
}
</style>
