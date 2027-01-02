<template>
  <div class="demo">
    <a-typography-title :level="3">导航守卫演示 · Editor 页</a-typography-title>
    <a-typography-paragraph>
      本页通过 <code>onBeforeRouteLeave</code>（组合式 API 写法，等价于选项
      <code>beforeRouteLeave</code>）拦截离开：勾选「未保存修改」后再点击离开，
      会弹出确认框；点取消则导航被中止，页面保持不变。
    </a-typography-paragraph>

    <a-checkbox v-model:checked="dirty">有未保存的修改</a-checkbox>

    <div class="actions">
      <a-button type="primary" @click="leave('/router/nav-guard')">离开到演示页</a-button>
      <a-button @click="leave('/router/nav-guard/about')">离开到 About 页</a-button>
      <a-button :disabled="!dirty" @click="dirty = false">保存（清除修改状态）</a-button>
    </div>

    <a-typography-paragraph type="secondary">
      最近一次离开结果：{{ lastResult }}
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Modal } from 'ant-design-vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'

const router = useRouter()
const dirty = ref(false)
const lastResult = ref('尚未尝试离开')

// 守卫可以返回 Promise：resolve(false) 等同于中止导航
onBeforeRouteLeave(() => {
  if (!dirty.value) return true
  return new Promise((resolve) => {
    Modal.confirm({
      title: '有未保存的修改',
      content: '确定要离开吗？离开后修改将丢失。',
      okText: '离开',
      cancelText: '留在本页',
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  })
})

async function leave(path) {
  const failure = await router.push(path)
  lastResult.value = failure
    ? '已被 beforeRouteLeave 拦截（aborted），仍停留在本页'
    : '已离开本页'
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
</style>
