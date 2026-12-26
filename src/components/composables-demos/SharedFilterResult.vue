<template>
  <a-card title="组件 B · 结果展示面板" size="small" class="result-card" data-shared-result>
    <p class="summary">
      命中 <b data-result-count>{{ filteredItems.length }}</b> / {{ items.length }} 项
      <a-tag v-for="condition in activeConditions" :key="condition" color="blue">
        {{ condition }}
      </a-tag>
      <a-tag v-if="!hasActiveFilter" color="default">未使用筛选条件</a-tag>
    </p>

    <a-list :data-source="filteredItems" size="small" bordered>
      <template #renderItem="{ item }">
        <a-list-item :data-result-item="item.id">
          <span>{{ item.name }}</span>
          <a-tag :color="item.category === 'done' ? 'green' : 'orange'">
            {{ item.category === 'done' ? '已完成' : '待办' }}
          </a-tag>
          <a-tag :color="item.available ? 'blue' : 'default'">
            {{ item.available ? '可用' : '不可用' }}
          </a-tag>
        </a-list-item>
      </template>
      <template #header>
        <span class="list-header">列表数据（组件 B 内部私有数据）</span>
      </template>
    </a-list>
  </a-card>
</template>

<script setup>
// 组件 B：与组件 A 没有 props / emit 关系，但通过同一个组合式函数读取到相同的筛选状态
import { computed } from 'vue'
import { useSharedFilter } from '@/composables/useSharedFilter'

const { filter, activeConditions, hasActiveFilter } = useSharedFilter()

// 组件 B 自己的业务数据；真实项目中可能来自接口
const items = [
  { id: 1, name: '按钮组件 Button', category: 'todo', available: true },
  { id: 2, name: '卡片组件 Card', category: 'done', available: true },
  { id: 3, name: '弹窗组件 Modal', category: 'todo', available: false },
  { id: 4, name: '表格组件 Table', category: 'done', available: true },
  { id: 5, name: '上传组件 Upload', category: 'todo', available: true },
  { id: 6, name: '树形组件 Tree', category: 'done', available: false },
]

const filteredItems = computed(() => {
  const keyword = filter.keyword.trim().toLowerCase()
  return items.filter((item) => {
    const matchKeyword = !keyword || item.name.toLowerCase().includes(keyword)
    const matchCategory = filter.category === 'all' || item.category === filter.category
    const matchAvailable = !filter.onlyAvailable || item.available
    return matchKeyword && matchCategory && matchAvailable
  })
})
</script>

<style lang="less" scoped>
.result-card {
  height: 100%;
}

.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin: 0 0 12px;
  font-size: 13px;
}

.list-header {
  font-size: 13px;
  color: @color-text-secondary;
}
</style>
