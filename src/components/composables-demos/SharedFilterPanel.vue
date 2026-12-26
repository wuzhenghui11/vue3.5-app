<template>
  <a-card title="组件 A · 筛选控制面板" size="small" class="panel-card" data-shared-panel>
    <div class="field">
      <span class="field-label">关键词（最多 30 字）</span>
      <a-input
        :value="filter.keyword"
        placeholder="例如：按钮"
        allow-clear
        data-filter-keyword
        @update:value="setKeyword"
      />
    </div>

    <div class="field">
      <span class="field-label">分类</span>
      <a-radio-group
        :value="filter.category"
        size="small"
        data-filter-category
        @update:value="setCategory"
      >
        <a-radio-button value="all">全部</a-radio-button>
        <a-radio-button value="todo">待办</a-radio-button>
        <a-radio-button value="done">已完成</a-radio-button>
      </a-radio-group>
    </div>

    <div class="field">
      <a-checkbox
        :checked="filter.onlyAvailable"
        data-filter-available
        @update:checked="setOnlyAvailable"
      >
        仅看可用项
      </a-checkbox>
    </div>

    <div class="panel-footer">
      <a-button
        size="small"
        :disabled="!hasActiveFilter"
        data-filter-reset
        @click="resetFilter"
      >
        重置筛选
      </a-button>
      <span class="footer-hint">
        当前：{{ filter.keyword || '无关键词' }} / {{ filter.category }} /
        {{ filter.onlyAvailable ? '仅可用' : '全部可用性' }}
      </span>
    </div>
  </a-card>
</template>

<script setup>
// 组件 A：只负责修改共享筛选条件，不关心数据如何过滤
import { useSharedFilter } from '@/composables/useSharedFilter'

const { filter, hasActiveFilter, setKeyword, setCategory, setOnlyAvailable, resetFilter } =
  useSharedFilter()
</script>

<style lang="less" scoped>
.panel-card {
  height: 100%;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}

.field-label {
  font-size: 13px;
  color: @color-text-secondary;
}

.panel-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  padding-top: 12px;
  border-top: 1px dashed @demo-border;
}

.footer-hint {
  font-size: 12px;
  color: @color-text-secondary;
}
</style>
