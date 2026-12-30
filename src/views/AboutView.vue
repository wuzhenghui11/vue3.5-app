<template>
  <a-card class="about" title="About">
    <a-result
      @click="goSettings"
      status="info"
      title="This is an about page"
      sub-title="这是一个关于页面的示例。"
    />
    <!-- <router-view></router-view> -->
  </a-card>
</template>

<plugin-test>
  123
</plugin-test>
<script setup>
import { useRoute, useRouter } from 'vue-router'
const router = useRouter()
const route = useRoute()

function goSettings () {
  // router.push('/settings#team')
}
console.dir(route);
const obj = router.resolve({ name: 'not-found', params: { pathMatch: ['a', 'b'] } })
console.dir(obj)
console.log(obj.href, 123)
</script>
<style lang="less" scoped>
.about {
  max-width: 720px;
  margin: 0 auto;
}
</style>
