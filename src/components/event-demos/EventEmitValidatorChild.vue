<template>
  <div class="panel panel-row">
    <div class="panel-head">
      <span>子组件（通过 defineEmits 校验 submit 事件参数）</span>
      <a-tag color="blue">emit('submit', payload)</a-tag>
    </div>

    <div class="actions">
      <a-button type="primary" @click="submit({ name: 'Vue 3.5', amount: 50 })">
        触发合法事件（name + amount=50）
      </a-button>
      <a-button danger @click="submit({ name: '', amount: 50 })">
        触发非法事件（空 name）
      </a-button>
      <a-button danger @click="submit({ name: 'Vue 3.5', amount: 200 })">
        触发非法事件（amount=200 超限）
      </a-button>
    </div>

    <a-typography-paragraph type="secondary" class="tip">
      触发事件：<code>submit</code>；校验规则：<code>name</code> 非空且 <code>amount</code> 为 1–100 的整数。
      校验函数返回 <code>false</code> 时 Vue 在开发控制台告警，但事件仍会派发到父组件。
    </a-typography-paragraph>
  </div>
</template>

<script>
// defineEmits 会提升到模块作用域，validator 需定义在普通 script 块中；
// 导出后供父组件复用同一规则展示页面反馈，避免规则重复。
export function validateSubmitPayload(payload) {
  return (
    typeof payload?.name === 'string' &&
    payload.name.trim().length > 0 &&
    Number.isInteger(payload.amount) &&
    payload.amount >= 1 &&
    payload.amount <= 100
  )
}
</script>

<script setup>
const emit = defineEmits({
  // 对象语法：键为事件名，值为校验函数；返回 false 时 Vue 在开发环境打印警告
  submit: validateSubmitPayload,
  // 无需校验的事件写 null
  cancel: null,
})

function submit(payload) {
  emit('submit', payload)
}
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

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tip {
  margin: 12px 0 0;
}
</style>
