<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：解构 prop 的响应性</a-typography-title>

    <a-typography-paragraph>
      Vue 3.5+ 支持响应式 props 解构：在模板或 <code>watch</code> getter 中直接访问解构出的
      <code>count</code> 是响应式的（编译器会改写成 <code>props.count</code>）。
      但把它作为<b>函数实参</b>传给外部函数时，实参只在 setup 阶段求值一次，
      外部函数拿到的是普通值快照，响应性就此断开。
    </a-typography-paragraph>

    <a-card title="① 操作区：把解构 prop 传给外部函数" size="small" class="block">
      <div class="actions">
        <a-button type="primary" @click="count++">count + 1</a-button>
        <a-button @click="count = 0">重置</a-button>
      </div>

      <PropReactivityChild :count="count" />
    </a-card>

    <a-card title="② 核心写法" size="small" class="block">
      <pre class="code">const { count } = defineProps({ count: Number })

// ❌ 实参只求值一次：外部函数拿到普通数字，内部 computed 无依赖可追踪
useLabel(count)

// ✅ 传 getter：外部函数用 toValue 调用时读取 props.count，建立响应式依赖
useLabel(() =&gt; count)

// ✅ 传 ref：toRef 把 prop 转成 ref，读取 .value 时建立依赖
useLabel(toRef(() =&gt; count))
// 若保留 const props = defineProps(...)，也可写 toRef(props, 'count')

// 外部函数（composable / 工具函数）
function useLabel(source) {
  const label = computed(() =&gt; `当前值：${toValue(source)}`)
  return label
}</pre>
    </a-card>

    <a-card title="③ 原理与适用场景" size="small" class="block">
      <a-list size="small" :data-source="notes">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-typography-paragraph type="secondary">
      对比看：<RouterLink to="/component/is-attr">is 属性动态组件 →</RouterLink>
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PropReactivityChild from '@/components/props-demos/PropReactivityChild.vue'

const count = ref(0)

const notes = [
  '3.5 的响应式解构是编译期改写（count → props.foo），只覆盖同一组件 script setup 内的直接访问。',
  '函数实参在调用时求值，setup 只执行一次；外部函数基于普通值创建的 computed / watch 不会再随 prop 变化。',
  '需要「活」的数据源时传 getter（() => foo）或 ref（toRef(props, foo)），外部用 toValue 归一化即可兼容两者。',
  '若外部函数只需那一刻的快照（一次性格式化、发请求），直接传值没问题，不必包 getter。',
  '3.4 及以下解构出来就是常量，模板里也不更新；此时要么不解构直接用 props.foo，要么用 toRef(props, foo)。',
]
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
  margin-bottom: 16px;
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
