<template>
  <div class="child-card">
    <a-typography-title :level="5">子路由 · detail</a-typography-title>
    <a-typography-paragraph>
      这是父级路由 <code>children</code> 中的第二个子路由，同样渲染在父组件的
      <code>&lt;RouterView /&gt;</code> 内。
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
