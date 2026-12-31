<template>
  <div class="child-card">
    <a-typography-title :level="5">子路由 · overview（默认子路由）</a-typography-title>
    <a-typography-paragraph>
      访问 <code>/router/nested-redirect</code> 时，父级
      <code>redirect</code> 会跳转到 <code>/router/nested-redirect/overview</code>，
      因此这里就是默认展示内容。
    </a-typography-paragraph>
  </div>
</template>

<style lang="less" scoped>
.child-card {
  margin-top: 12px;
  padding: 12px 16px;
  background: @color-bg-muted;
  border-radius: @radius-sm;
}
</style>
