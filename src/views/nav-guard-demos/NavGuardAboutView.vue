<template>
  <div class="demo">
    <a-typography-title :level="3">导航守卫演示 · About 页</a-typography-title>
    <a-typography-paragraph>
      这是全局守卫各场景的目标页。能进入这里说明对应导航没有被中止。
    </a-typography-paragraph>
    <a-alert v-if="route.query.redirected === '1'" type="success" show-icon message="本次访问来自守卫中的重定向（query.redirected = 1）" />
    <a-alert v-else type="info" show-icon message="正常进入（未触发任何拦截）" />
    <p>当前 query：<code>{{ JSON.stringify(route.query) }}</code></p>
    <RouterLink to="/router/nav-guard"><a-button>返回演示页</a-button></RouterLink>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
</style>
