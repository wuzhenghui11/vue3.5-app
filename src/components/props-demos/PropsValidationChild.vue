<template>
  <div class="panel panel-row">
    <div class="panel-head">
      <span>子组件（Props 校验演示）</span>
      <a-tag :color="statusValid ? 'green' : 'red'" class="status-tag">
        status: {{ status }} · {{ statusValid ? '合法' : '非法' }}
      </a-tag>
    </div>

    <div class="rows">
      <div class="row panel-row">
        <span class="label">① 对象 prop</span>
        <div class="content">
          <code>profile</code>
          <span>
            name = <b class="profile-name">{{ profile.name }}</b>，
            level = <b class="profile-level">{{ profile.level }}</b>
          </span>
        </div>
      </div>

      <div class="row panel-row">
        <span class="label">② 自定义校验</span>
        <div class="content">
          <code>status</code>
          <span class="validator-result">
            validator：{{ statusValid ? '通过' : '不通过（开发环境控制台会给出警告）' }}
          </span>
        </div>
      </div>

      <div class="row panel-row">
        <span class="label">③ 函数 prop</span>
        <div class="content">
          <code>formatter</code>
          <span>formatter('Hello Vue') → <b class="formatted-text">{{ formattedText }}</b></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// defineProps 会提升到模块作用域，validator 只能引用模块作用域的常量/函数
const ALLOWED_STATUS = ['draft', 'published', 'archived']

function validateStatus(value) {
  return ALLOWED_STATUS.includes(value)
}
</script>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // ① 对象类型的 default 必须写成工厂函数，避免多个组件实例共享同一个对象引用
  profile: {
    type: Object,
    default: () => ({ name: '默认用户', level: 1 }),
  },
  // ② 自定义校验函数：返回 true 通过，返回 false 时 Vue 在开发环境打印警告
  status: {
    type: String,
    validator: validateStatus,
  },
  // ③ 函数类型的 default 直接就是函数本身，Vue 不会把它当作工厂调用
  formatter: {
    type: Function,
    default: (text) => `【默认格式化】${text}`,
  },
})

// 复用同一个校验函数，在界面上直观呈现合法/非法状态
const statusValid = computed(() => validateStatus(props.status))
const formattedText = computed(() => props.formatter('Hello Vue'))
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
  padding: 10px 12px;
  background: @color-white;
  border: 1px solid @color-border-light;
  border-left: 3px solid #1890ff;
  border-radius: @radius-md;
}

.label {
  display: block;
  margin-bottom: 4px;
  font-weight: 600;
}

.content {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.validator-result {
  font-variant-numeric: tabular-nums;
}
</style>
