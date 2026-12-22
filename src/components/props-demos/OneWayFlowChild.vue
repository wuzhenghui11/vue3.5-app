<template>
  <div class="panel panel-row">
    <div class="panel-head">
      <span>子组件（只接收 prop，不直接修改它）</span>
      <a-tag color="blue" class="child-prop-tag">prop count = {{ count }}</a-tag>
    </div>

    <div class="rows">
      <div class="row panel-row">
        <span class="label">父组件传入</span>
        <code>:count="count"</code>
        <b class="child-prop-value">{{ count }}</b>
      </div>
      <div class="row panel-row">
        <span class="label">子组件派生</span>
        <code>count * 2</code>
        <b class="child-double">{{ count * 2 }}</b>
      </div>
      <div class="row panel-row">
        <span class="label">子组件内部computed属性</span>
        <code>count3 * 10</code>
        <b class="child-multiple">{{ count3 }}</b>
      </div>
      <div class="row panel-row">
        <span class="label">子组件内部属性</span>
        <code>count2</code>
        <b class="inner-prop">{{ count2 }}</b>
      </div>
    </div>

    <div class="actions">
      <a-button type="primary" @click="emit('update:count', count + 1)">子组件：+1</a-button>
      <a-button @click="emit('update:count', count - 1)">子组件：-1</a-button>
      <a-button @click="emit('update:count', 0)">子组件：重置为 0</a-button>
      <a-button @click="count2++">内部count2++</a-button>
      <a-button @click="count2--">内部count2--</a-button>
      <a-button @click="emit('update:count', count2)">用内部count2改变父组件的count</a-button>
    </div>

    <a-typography-paragraph type="secondary" class="tip">
      子组件不写 <code>count++</code>，而是通过 <code>emit('update:count', 新值)</code>
      向上发出修改请求，由父组件更新状态后再经 prop 回流到自身。
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
// prop 是只读的：子组件只能读取，不能直接赋值（否则 Vue 会警告且父组件状态不同步）
const props = defineProps({
  count: { type: Number, required: true },
})
// count2 是内部属性，子组件可以直接修改它
const count2 = ref(props.count)
// count3 是进一步转换后的
const count3 = computed(() => props.count * 10)

// 子组件向上声明可触发的事件，把新值交给父组件决定
const emit = defineEmits(['update:count'])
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
  border-left: 3px solid #1890ff;
  border-radius: @radius-md;
}

.label {
  min-width: 96px;
  font-weight: 600;
}

.row b {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.tip {
  margin: 12px 0 0;
}
</style>
