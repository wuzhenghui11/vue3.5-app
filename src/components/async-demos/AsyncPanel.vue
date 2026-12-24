<template>
  <section class="async-panel" data-async-panel>
    <span class="loaded-badge">独立 chunk 已加载</span>
    <h3 class="title">AsyncPanel 渲染成功</h3>
    <p class="description">
      这个面板没有进入页面主包，只有加载器执行后才会请求对应资源。现在它已经是一个正常的 Vue
      组件，可以维护自己的响应式状态。
    </p>

    <div class="details">
      <div class="detail-item">
        <span>挂载时间</span>
        <strong>{{ mountedAt }}</strong>
      </div>
      <div class="detail-item">
        <span>资源加载方式</span>
        <strong>动态 import()</strong>
      </div>
    </div>

    <button type="button" class="counter-button" @click="count += 1">
      组件内部交互：{{ count }} 次
    </button>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'

const count = ref(0)
const mountedAt = new Date().toLocaleTimeString('zh-CN', { hour12: false })

onMounted(() => {
  console.info('[AsyncPanel] 异步资源已加载，组件挂载完成。')
})
</script>

<style lang="less" scoped>
.async-panel {
  padding: 22px;
  background: linear-gradient(135deg, #f0f9ff 0%, #ecfdf5 100%);
  border: 1px solid #91caff;
  border-radius: @radius-lg;
}

.loaded-badge {
  display: inline-block;
  padding: 3px 9px;
  font-size: 12px;
  color: #0958d9;
  background: #dbeafe;
  border-radius: 999px;
}

.title {
  margin: 12px 0 8px;
  font-size: 20px;
}

.description {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: @color-text-secondary;
}

.details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 16px 0;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  font-size: 12px;
  background: rgb(255 255 255 / 72%);
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.detail-item span {
  color: @color-text-secondary;
}

.counter-button {
  padding: 7px 14px;
  font: inherit;
  font-size: 13px;
  color: #fff;
  cursor: pointer;
  background: #1677ff;
  border: 0;
  border-radius: @radius-md;
  transition: background 0.2s;
}

.counter-button:hover {
  background: #0958d9;
}

@media (max-width: 600px) {
  .details {
    grid-template-columns: 1fr;
  }
}
</style>
