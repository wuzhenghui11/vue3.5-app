<template>
  <div class="panel profile">
    <div class="avatar">A</div>
    <div class="info">
      <h4 class="name">{{ title }}</h4>
      <p class="desc">前端工程师 · Vue 爱好者</p>
      <div class="row">
        <a-tag color="green">内部点击：{{ count }} 次</a-tag>
        <a-button size="small" @click="count++">组件内部 +1</a-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

// 父组件通过动态组件传入的 props
defineProps({
  title: { type: String, default: '资料卡组件' },
})

// 组件内部状态：用来观察切换时组件是否被销毁重建
const count = ref(0)
</script>

<style lang="less" scoped>
.panel {
  padding: 16px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: @radius-lg;
}

.profile {
  display: flex;
  gap: 12px;
  align-items: center;
}

.avatar {
  display: grid;
  flex: 0 0 48px;
  place-items: center;
  width: 48px;
  height: 48px;
  font-weight: 600;
  color: @color-white;
  background: #52c41a;
  border-radius: 50%;
}

.name {
  margin: 0 0 4px;
}

.desc {
  margin: 0 0 8px;
  color: @color-text-secondary;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
</style>
