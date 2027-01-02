<template>
  <div class="demo">
    <a-typography-title :level="3">导航守卫演示 · Protected 页</a-typography-title>
    <a-typography-paragraph>
      本页在组件内注册了 <code>beforeRouteEnter</code>：进入时若携带
      <code>?deny=1</code>，守卫返回 false，导航被中止，页面不会渲染。
    </a-typography-paragraph>
    <a-alert type="success" show-icon message="已通过 beforeRouteEnter，成功进入受保护页面" />
    <RouterLink to="/router/nav-guard"><a-button>返回演示页</a-button></RouterLink>
  </div>
</template>

<script>
// beforeRouteEnter 在组件创建之前执行，此时拿不到组件实例（this），
// 只能依赖 to / from 做判断；如需访问实例，要用 next(vm => ...) 的回调形式。
export default {
  beforeRouteEnter(to, from, next) {
    if (to.query.deny === '1') {
      // 返回 false / next(false)：中止导航，router.push resolve 为 aborted
      next(false)
      return
    }
    next()
  },
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
</style>
