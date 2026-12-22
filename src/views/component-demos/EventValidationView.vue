<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：事件校验</a-typography-title>

    <a-typography-paragraph>
      事件校验用于在事件触发时检查参数或表单数据是否合法。下面包含两个独立场景：
      一是组件自定义事件的 <code>defineEmits</code> 参数校验，二是 Ant Design Form 的
      表单校验。每个场景都标明了触发事件、校验规则与反馈方式。
    </a-typography-paragraph>

    <a-card title="① 场景一：组件自定义事件参数校验（defineEmits validator）" size="small" class="block">
      <EventEmitValidatorChild @submit="onEmitSubmit" />

      <div v-if="emitResult" class="result emit-result panel-row" :class="emitResult.valid ? 'ok' : 'fail'">
        <a-tag :color="emitResult.valid ? 'green' : 'red'">
          {{ emitResult.valid ? '校验通过' : '校验不通过' }}
        </a-tag>
        <span>父组件收到 payload：<code>{{ emitResult.payloadText }}</code></span>
        <span class="feedback">{{ emitResult.feedback }}</span>
      </div>
    </a-card>

    <a-card title="② 场景二：表单事件校验（Ant Design Form rules）" size="small" class="block">
      <a-form
        ref="formRef"
        :model="form"
        :rules="rules"
        layout="vertical"
        @finish="onFinish"
        @finishFailed="onFinishFailed"
      >
        <a-form-item label="邮箱（change / blur 触发校验）" name="email">
          <a-input
            v-model:value="form.email"
            class="field-control"
            placeholder="name@example.com"
            @input="onFieldInput('email', 'input')"
            @blur="onFieldBlur('email')"
          />
        </a-form-item>

        <a-form-item label="年龄（18–60 整数）" name="age">
          <a-input
            v-model:value="form.age"
            class="field-control"
            placeholder="请输入 18–60 的整数"
            @input="onFieldInput('age', 'input')"
            @blur="onFieldBlur('age')"
          />
        </a-form-item>

        <a-space>
          <a-button type="primary" html-type="submit">提交（触发 submit 校验）</a-button>
          <a-button @click="resetForm">重置</a-button>
        </a-space>
      </a-form>

      <a-alert
        v-if="formResult"
        class="form-submit-result"
        :type="formResult.valid ? 'success' : 'error'"
        :show-icon="true"
        :message="formResult.valid ? '提交校验通过' : '提交校验不通过'"
        :description="formResult.feedback"
      />

      <a-list v-if="eventLogs.length" size="small" :data-source="eventLogs" class="log-list">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-tag :color="item.valid ? 'success' : 'error'" class="log-event">
              {{ item.event }}
            </a-tag>
            <span>{{ item.text }}</span>
          </a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-card title="③ 核心写法" size="small" class="block">
      <pre class="code code-preview">// 场景一：组件自定义事件参数校验
export function validateSubmitPayload(payload) {
  return payload?.name?.trim() &amp;&amp; Number.isInteger(payload.amount)
    &amp;&amp; payload.amount &gt;= 1 &amp;&amp; payload.amount &lt;= 100
}

const emit = defineEmits({
  submit: validateSubmitPayload, // 返回 false 时开发环境控制台告警
  cancel: null,                  // 无需校验的事件
})

&lt;!-- 场景二：Ant Design Form 校验 --&gt;
&lt;a-form ref="formRef" :model="form" :rules="rules"
  layout="vertical" @finish="onFinish" @finishFailed="onFinishFailed"&gt;
  &lt;a-form-item label="邮箱" name="email"&gt;
    &lt;a-input v-model:value="form.email" /&gt;
  &lt;/a-form-item&gt;
&lt;/a-form&gt;

const rules = {
  email: [
    { required: true, whitespace: true, message: '邮箱不能为空', trigger: ['change', 'blur'] },
    { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确', trigger: ['change', 'blur'] },
  ],
}</pre>
    </a-card>

    <a-card title="④ 触发事件 / 校验规则 / 反馈方式对照" size="small" class="block">
      <a-list size="small" :data-source="notes">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-typography-paragraph type="secondary">
      对比看：<RouterLink to="/component/props-validation">Props 校验 →</RouterLink>
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import EventEmitValidatorChild, {
  validateSubmitPayload,
} from '@/components/event-demos/EventEmitValidatorChild.vue'

// ---------------- 场景一：defineEmits 事件参数校验 ----------------
const emitResult = ref(null)

function onEmitSubmit(payload) {
  const valid = validateSubmitPayload(payload)
  emitResult.value = {
    payloadText: JSON.stringify(payload),
    valid,
    feedback: valid
      ? '参数满足 defineEmits 校验规则'
      : '校验函数返回 false：控制台出现 Vue 警告，但事件仍会派发到父组件',
  }
  pushLog('emit:submit', `payload=${JSON.stringify(payload)}，${valid ? '通过' : '不通过'}`)
}

// ---------------- 场景二：Ant Design Form 校验 ----------------
const formRef = ref()
const form = reactive({ email: '', age: '' })
const formResult = ref(null)
const eventLogs = ref([])

// 使用 Ant Design Vue 的 Rule[] 规则，触发时机由 trigger 声明
const rules = {
  email: [
    { required: true, whitespace: true, message: '邮箱不能为空', trigger: ['change', 'blur'] },
    {
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      message: '邮箱格式不正确（需包含 @ 和域名）',
      trigger: ['change', 'blur'],
    },
  ],
  age: [
    { required: true, whitespace: true, message: '年龄不能为空', trigger: ['change', 'blur'] },
    {
      validator: (_rule, value) => {
        const num = Number(value)
        if (!Number.isInteger(num) || num < 18 || num > 60) {
          return Promise.reject(new Error('年龄需为 18–60 的整数'))
        }
        return Promise.resolve()
      },
      trigger: ['change', 'blur'],
    },
  ],
}

function pushLog(event, text, valid = true) {
  eventLogs.value.unshift({ event, text, valid })
  if (eventLogs.value.length > 6) eventLogs.value.pop()
}

// 事件监听仅用于记录日志；校验完全由 Form rules 驱动
async function logFieldEvent(event, field) {
  let valid = true
  let message = '通过'
  try {
    await formRef.value?.validateFields([field])
  } catch (error) {
    valid = false
    message = error?.errorFields?.[0]?.errors?.[0] ?? '校验不通过'
  }
  pushLog(event, `当前值「${form[field]}」→ ${message}`, valid)
}

function onFieldInput(field, type) {
  logFieldEvent(`${type}:${field}`, field)
}

function onFieldBlur(field) {
  logFieldEvent(`blur:${field}`, field)
}

function onFinish() {
  formResult.value = {
    valid: true,
    feedback: '邮箱与年龄均满足校验规则，提交成功',
  }
  pushLog('submit:form', '全部字段通过，提交成功', true)
}

function onFinishFailed({ errorFields }) {
  const messages = errorFields.flatMap((field) => field.errors)
  formResult.value = {
    valid: false,
    feedback: `提交被拦截：${messages.join('；')}`,
  }
  pushLog('submit:form', '存在非法字段，提交被拦截', false)
}

function resetForm() {
  formRef.value?.resetFields()
  formResult.value = null
  eventLogs.value = []
}

const notes = [
  '场景一触发事件为自定义 submit；规则由 defineEmits 对象语法的 validator 定义；校验不通过时 Vue 在开发环境打印 Invalid event arguments 警告，并弹出页面结果反馈，但不会阻止事件派发。',
  '场景二使用 Ant Design Form：由 :model / :rules 与 a-form-item 的 name 关联字段，trigger 控制 change / blur 触发时机；提交通过 @finish / @finishFailed 回调给出 a-alert 反馈，并保留 input / blur / submit 事件日志。',
  'defineEmits 的校验函数与 defineProps 一样会被编译提升到模块作用域，需定义在普通 script 块或独立模块中，不能直接引用 script setup 内的局部变量。',
  '与 Props 校验相同，事件校验主要面向开发期发现错误调用；提交类场景仍需在事件处理函数中显式拦截非法数据，避免依赖控制台警告。',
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

.field-control {
  width: 280px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.result {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  margin-top: 12px;
  border: 1px solid @color-border-light;
  border-left: 3px solid @demo-primary;
  border-radius: @radius-md;
  background: @color-bg-subtle;
}

.result.ok {
  border-left-color: #52c41a;
}

.result.fail {
  border-left-color: #ff4d4f;
}

.feedback {
  color: @color-text-secondary;
  font-size: 12px;
}

.log-list {
  margin-top: 12px;
}

.log-event {
  min-width: 96px;
  font-weight: 600;
}

.code {
  padding: 12px;
  margin: 0;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.7;
  background: @color-bg-muted;
  border-radius: @radius-md;
}
</style>
