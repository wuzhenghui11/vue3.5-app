<template>
  <div class="demo">
    <a-typography-title :level="3">
      Demo · 嵌套路由：同时包含 children 与 redirect 时必须提供 component
    </a-typography-title>

    <a-typography-paragraph>
      父级路由记录 <code>/router/nested-redirect</code> 同时配置了
      <code>children</code>、<code>redirect</code> 和
      <code>component</code>。访问父路径时会被重定向到默认子路由
      <code>overview</code>，由父组件里的 <code>&lt;RouterView /&gt;</code>
      负责渲染子路由内容。
    </a-typography-paragraph>

    <a-alert type="success" show-icon class="tip">
      <template #message>
        正确配置：父路由有 <code>component</code>，重定向后父组件正常挂载，
        子路由内容渲染在下方嵌套的 <code>&lt;RouterView /&gt;</code> 区域。
      </template>
    </a-alert>

    <a-typography-title :level="4">配置对照</a-typography-title>
    <pre class="code-block">{{ correctConfig }}</pre>

    <a-alert type="warning" show-icon class="tip">
      <template #message>
        错误配置：只写 <code>children</code> + <code>redirect</code> 而省略
        <code>component</code>，父级缺少渲染出口，嵌套子路由无法挂载；
        规则要求这种记录必须同时包含 <code>component</code>。
      </template>
    </a-alert>

    <a-typography-title :level="4">当前路由信息（运行时验证）</a-typography-title>
    <ul class="route-info">
      <li>当前完整路径：<code>{{ route.fullPath }}</code></li>
      <li>匹配记录数：<code>{{ route.matched.length }}</code></li>
      <li>
        父级记录是否带 component：
        <code>{{ parentHasComponent }}</code>
      </li>
      <li>
        当前渲染链：
        <code>{{ route.matched.map((r) => r.name).join(' → ') }}</code>
      </li>
    </ul>

    <div class="actions">
      <RouterLink to="/router/nested-redirect/overview">
        <a-button>子路由：overview</a-button>
      </RouterLink>
      <RouterLink to="/router/nested-redirect/detail">
        <a-button>子路由：detail</a-button>
      </RouterLink>
      <a-button type="primary" @click="goParent">重新访问父路径（触发 redirect）</a-button>
    </div>

    <div class="nested-outlet">
      <a-typography-text strong>嵌套 RouterView 渲染区域：</a-typography-text>
      <RouterView />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const correctConfig = `{
  path: '/router/nested-redirect',
  component: () => import('@/views/router-demos/NestedRedirectLayout.vue'),
  redirect: '/router/nested-redirect/overview',
  children: [
    { path: 'overview', component: Overview },
    { path: 'detail', component: Detail },
  ],
}`

// 找到当前匹配链里的父级记录，验证其确实带有 component
const parentRecord = computed(() =>
  route.matched.find((record) => record.name === 'router-nested-redirect'),
)
const parentHasComponent = computed(() => Boolean(parentRecord.value?.components?.default))

// 再次访问父路径：router 会按 redirect 跳到默认子路由
function goParent() {
  router.push('/router/nested-redirect')
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
.tip {
  margin: 12px 0;
}
.code-block {
  padding: 12px;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.6;
  background: @color-bg-muted;
  border-radius: @radius-sm;
}
.route-info {
  padding-left: 20px;
  line-height: 2;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}
.nested-outlet {
  padding: 16px;
  border: 1px dashed @color-border-light;
  border-radius: @radius-sm;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
</style>
