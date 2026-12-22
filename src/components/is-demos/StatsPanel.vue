<template>
  <div class="panel">
    <h4 class="title">{{ title }}</h4>

    <div class="grid">
      <div v-for="item in stats" :key="item.label" class="stat">
        <div class="value">{{ item.value }}</div>
        <div class="label">{{ item.label }}</div>
      </div>
    </div>

    <div class="row">
      <a-tag color="blue">内部点击：{{ count }} 次</a-tag>
      <a-button size="small" @click="count++">组件内部 +1</a-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  title: { type: String, default: '统计面板组件' },
})

// 组件内部状态：用来观察切换时组件是否被销毁重建
const count = ref(0)

const stats = [
  { label: '访问量', value: 1024 },
  { label: '转化率', value: '12%' },
  { label: '待处理', value: 8 },
]
</script>

<style lang="less" scoped>
.panel {
  padding: 16px;
  background: #e6f4ff;
  border: 1px solid #91caff;
  border-radius: @radius-lg;
}

.title {
  margin: 0 0 12px;
}

.grid {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}

.stat {
  flex: 1;
  padding: 8px;
  text-align: center;
  background: @color-white;
  border-radius: @radius-md;
}

.value {
  font-size: 18px;
  font-weight: 600;
  color: #1677ff;
}

.label {
  color: @color-text-secondary;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
</style>
