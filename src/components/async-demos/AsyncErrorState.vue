<template>
  <div class="async-error" role="alert">
    <strong>异步组件加载失败</strong>
    <p>资源可能因网络波动或部署更新而暂时不可用，请检查网络后重试。</p>
    <p v-if="error?.message" class="error-detail">{{ error.message }}</p>
    <button type="button" class="retry-button" @click="$emit('retry')">重新加载</button>
  </div>
</template>

<script setup>
defineProps({
  error: { type: Error, default: null },
})

defineEmits(['retry'])
</script>

<style lang="less" scoped>
.async-error {
  max-width: 520px;
  padding: 22px;
  margin: 24px auto;
  text-align: center;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: @radius-lg;
}

strong {
  color: #cf1322;
}

p {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: @color-text-secondary;
}

.error-detail {
  padding: 6px 8px;
  overflow-wrap: anywhere;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  background: rgb(255 255 255 / 60%);
  border-radius: @radius-sm;
}

.retry-button {
  padding: 7px 18px;
  margin-top: 16px;
  font: inherit;
  font-size: 13px;
  color: #fff;
  cursor: pointer;
  background: #cf1322;
  border: 0;
  border-radius: @radius-md;
}

.retry-button:hover {
  background: #a8071a;
}
</style>
