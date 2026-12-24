<template>
  <div class="async-loading" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
    <div>
      <strong>正在加载异步组件…</strong>
      <p>加载器已执行，正在等待独立 chunk 返回。</p>
    </div>
  </div>
</template>

<style lang="less" scoped>
.async-loading {
  display: flex;
  gap: 14px;
  align-items: center;
  justify-content: center;
  min-height: 210px;
  padding: 24px;
  color: @color-text-secondary;
}

.spinner {
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  border: 3px solid #bae0ff;
  border-top-color: #1677ff;
  border-radius: 50%;
  animation: async-spin 0.8s linear infinite;
}

strong {
  font-size: 14px;
  color: #262626;
}

p {
  margin: 6px 0 0;
  font-size: 12px;
}

@keyframes async-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
    border-top-color: #1677ff;
  }
}
</style>
