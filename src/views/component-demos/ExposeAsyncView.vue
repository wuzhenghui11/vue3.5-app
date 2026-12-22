<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 异步 setup 中的 defineExpose</a-typography-title>

    <a-typography-paragraph>
      <code>&lt;script setup&gt;</code> 里使用顶层 <code>await</code> 时，组件会变成异步组件，
      必须放在 <code>&lt;Suspense&gt;</code> 中渲染。此时 <code>defineExpose</code>
      <b>必须在任何 await 之前调用</b>：await 之后再暴露的属性/方法，父组件通过模板引用访问不到。
    </a-typography-paragraph>

    <a-card title="① defineExpose 在 await 之前（正确）" size="small" class="block">
      <Suspense>
        <ExposeBeforeAwait ref="beforeRef" />
        <template #fallback>
          <span class="fallback"><a-spin size="small" /> 子组件异步初始化中…</span>
        </template>
      </Suspense>

      <div class="actions">
        <a-button type="primary" @click="callBefore">通过模板引用调用 child.add()</a-button>
      </div>

      <a-alert :type="beforeOk ? 'success' : 'info'" :message="beforeResult" show-icon />
    </a-card>

    <a-card title="② defineExpose 在 await 之后（错误）" size="small" class="block">
      <Suspense>
        <ExposeAfterAwait ref="afterRef" />
        <template #fallback>
          <span class="fallback"><a-spin size="small" /> 子组件异步初始化中…</span>
        </template>
      </Suspense>

      <div class="actions">
        <a-button @click="callAfter">通过模板引用调用 child.add()</a-button>
      </div>

      <a-alert :type="afterOk ? 'success' : 'error'" :message="afterResult" show-icon />
    </a-card>

    <a-card title="两个子组件的唯一差异" size="small" class="block">
      <pre class="code">// ✅ 正确
const count = ref(0)
function add() { count.value++; return count.value }
defineExpose({ count, add })
await init()

// ❌ 错误：await 之后才 expose
const count = ref(0)
function add() { count.value++; return count.value }
await init()
defineExpose({ count, add })</pre>
      <a-typography-paragraph type="secondary">
        原因：异步 setup 的返回值会先交给 Suspense 处理，组件实例的暴露对象需要在
        setup 同步阶段建立；await 之后的 defineExpose 已经错过了这个时机。
        父组件拿到的模板引用里看不到这些成员，调用方法会得到
        「不是函数」之类的错误。
      </a-typography-paragraph>
    </a-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import ExposeBeforeAwait from '@/components/expose-demos/ExposeBeforeAwait.vue'
import ExposeAfterAwait from '@/components/expose-demos/ExposeAfterAwait.vue'

const beforeRef = ref(null)
const afterRef = ref(null)

const beforeResult = ref('尚未调用')
const afterResult = ref('尚未调用')
const beforeOk = ref(false)
const afterOk = ref(false)

function callBefore() {
  const child = beforeRef.value
  if (!child) {
    beforeResult.value = '模板引用为空：子组件可能还没挂载完成'
    beforeOk.value = false
    return
  }

  try {
    const type = typeof child.add
    const value = child.add()
    beforeResult.value = `typeof child.add = ${type}；调用成功，count = ${value}`
    beforeOk.value = true
  } catch (err) {
    beforeResult.value = `调用失败：${err.message}`
    beforeOk.value = false
  }
}

function callAfter() {
  const child = afterRef.value
  if (!child) {
    afterResult.value = '模板引用为空：子组件可能还没挂载完成'
    afterOk.value = false
    return
  }

  try {
    const type = typeof child.add
    const value = child.add()
    afterResult.value = `typeof child.add = ${type}；调用成功，count = ${value}`
    afterOk.value = true
  } catch (err) {
    afterResult.value = `typeof child.add = ${typeof child.add}；调用失败：${err.message}`
    afterOk.value = false
  }
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
}

.fallback {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: @color-text-secondary;
}

.code {
  padding: 12px;
  margin: 0;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.7;
  background: @color-bg-subtle;
  border-radius: @radius-md;
}
</style>
