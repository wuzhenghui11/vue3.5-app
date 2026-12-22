<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：Props 校验</a-typography-title>

    <a-typography-paragraph>
      Props 校验在开发阶段帮助尽早发现传参错误。下面演示三种常见写法：
      <b>对象类型默认值</b>、<b>自定义校验函数</b>、<b>函数类型默认值</b>。
      切换下方的传参配置，即可观察子组件如何响应以及校验是否通过。
    </a-typography-paragraph>

    <a-card title="① 切换传参，观察校验效果" size="small" class="block">
      <div class="controls">
        <div class="control-row panel-row">
          <span class="control-label">对象 prop（profile）</span>
          <a-switch v-model:checked="useDefaultProfile" />
          <span class="control-hint">
            {{ useDefaultProfile ? '未传 profile → 使用默认对象' : '传入自定义对象 { name: 自定义用户, level: 5 }' }}
          </span>
        </div>

        <div class="control-row panel-row">
          <span class="control-label">自定义校验（status）</span>
          <a-radio-group v-model:value="status" size="small">
            <a-radio-button value="draft">draft</a-radio-button>
            <a-radio-button value="published">published</a-radio-button>
            <a-radio-button value="archived">archived</a-radio-button>
            <a-radio-button value="unknown">unknown（非法）</a-radio-button>
          </a-radio-group>
        </div>

        <div class="control-row panel-row">
          <span class="control-label">函数 prop（formatter）</span>
          <a-switch v-model:checked="useDefaultFormatter" />
          <span class="control-hint">
            {{ useDefaultFormatter ? '未传 formatter → 使用默认函数' : '传入自定义函数 (text) => ✦ TEXT ✦' }}
          </span>
        </div>
      </div>

      <PropsValidationChild v-bind="childProps" />
    </a-card>

    <a-card title="② 核心写法" size="small" class="block">
      <pre class="code code-preview">defineProps({
  // ① 对象类型：default 用工厂函数，避免多个实例共享同一对象
  profile: {
    type: Object,
    default: () =&gt; ({ name: '默认用户', level: 1 }),
  },
  // ② 自定义校验：返回布尔值；false 时开发环境在控制台告警
  status: {
    type: String,
    validator: (value) =&gt; ['draft', 'published', 'archived'].includes(value),
  },
  // ③ 函数类型：default 直接是函数本身，不会被当作工厂调用
  formatter: {
    type: Function,
    default: (text) =&gt; `【默认格式化】&#36;{text}`,
  },
})</pre>
    </a-card>

    <a-card title="③ 作用与效果" size="small" class="block">
      <a-list size="small" :data-source="notes">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-typography-paragraph type="secondary">
      对比看：<RouterLink to="/component/one-way-flow">单向数据流 →</RouterLink>
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import PropsValidationChild from '@/components/props-demos/PropsValidationChild.vue'

const useDefaultProfile = ref(true)
const useDefaultFormatter = ref(true)
const status = ref('draft')

const customProfile = { name: '自定义用户', level: 5 }
const customFormatter = (text) => `✦ ${text.toUpperCase()} ✦`

// 不传该 prop 时才会触发 default；用 v-bind 展开实现「真正未传」
const childProps = computed(() => ({
  ...(useDefaultProfile.value ? {} : { profile: customProfile }),
  status: status.value,
  ...(useDefaultFormatter.value ? {} : { formatter: customFormatter }),
}))

const notes = [
  '对象（或数组）类型的 default 必须返回工厂函数：直接写 default: {} 会让多个组件实例共享同一个对象，造成状态串改。',
  'validator 接收 prop 值，返回 true 表示合法；返回 false 时 Vue 在开发环境打印警告，但不会阻断渲染，生产构建会移除该校验。',
  '函数类型 prop 的 default 本身就是默认函数：Vue 检测到 type 为 Function 时不会调用 default，直接把它作为值使用。',
  '校验用于开发期尽早发现错误传参，不替代运行时兜底；若数据来自外部接口，仍应在使用处做防御性处理。',
  '注意：defineProps 会编译提升到模块作用域，validator 不能直接引用 script setup 内的局部变量，需定义在普通 script 块或独立模块中。',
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

.controls {
  display: grid;
  gap: 8px;
  margin-bottom: 16px;
}

.control-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.control-label {
  min-width: 160px;
  font-weight: 600;
}

.control-hint {
  color: @color-text-secondary;
  font-size: 12px;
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
