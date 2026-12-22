<template>
  <div class="panel">
    <div class="panel-head">
      <span>子组件（接收父组件的 <code>count</code>）</span>
      <a-tag color="blue">prop count = {{ count }}</a-tag>
    </div>

    <div class="rows">
      <div class="row bad">
        <span class="label">❌ 直接传解构值</span>
        <code>useLabel(count)</code>
        <b>{{ badLabel }}</b>
      </div>
      <div class="row good">
        <span class="label">✅ 传 getter</span>
        <code>useLabel(() =&gt; count)</code>
        <b>{{ goodLabelByGetter }}</b>
      </div>
      <div class="row good">
        <span class="label">✅ 传 toRef</span>
        <code>useLabel(toRef(() =&gt; count))</code>
        <b>{{ goodLabelByRef }}</b>
      </div>
    </div>

    <a-typography-paragraph type="secondary" class="tip">
      点击父组件的「count + 1」：只有第一行停在旧值，另外两行会跟着更新。
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { computed, toRef, toValue } from 'vue'

// Vue 3.5+：直接解构 defineProps，模板 / watch getter 中访问是响应式的
// （编译器会把 count 改写成 props.count）
const { count } = defineProps({
  count: { type: Number, default: 0 },
})

/**
 * 外部函数（真实项目里通常是 composable / 工具函数）。
 * 用 toValue 归一化入参：ref 读 .value，getter 会被调用，普通值原样返回。
 */
function useLabel(source) {
  const label = computed(() => `当前值：${toValue(source)}`)
  return label
}

// ❌ 实参在 setup 阶段只求值一次，外部函数拿到普通数字快照，computed 无响应式依赖
const badLabel = useLabel(count)

// ✅ getter：外部函数 toValue 调用它时读取 props.count，在 computed 内建立依赖
const goodLabelByGetter = useLabel(() => count)

// ✅ ref：toRef 把 prop 转成 ref，读取 .value 时建立依赖
const goodLabelByRef = useLabel(toRef(() => count))
</script>

<style lang="less" scoped>
.panel {
  padding: 16px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-lg;
}


.panel-head {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}


.rows {
  display: grid;
  gap: 8px;
}


.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  background: @color-white;
  border: 1px solid @color-border-light;
  border-left: 3px solid #d9d9d9;
  border-radius: @radius-md;
}


.row {
&.bad {
  border-left-color: #ff4d4f;
}
&.good {
  border-left-color: #52c41a;
}
}


.label {
  min-width: 120px;
  font-weight: 600;
}


.row b {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}


.tip {
  margin: 12px 0 0;
}
</style>
