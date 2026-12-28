<template>
  <div class="plugin-page">
    <a-typography-title :level="3">Demo · Vue 3 插件开发</a-typography-title>
    <a-typography-paragraph>
      三个插件均遵循 <code>{ install(app, options) }</code> 规范，在应用入口注册一次。
      每个示例都可独立复制使用，Composition API 通过 <code>inject</code> 获取插件能力。
    </a-typography-paragraph>

    <!-- Demo 1：全局工具类插件 -->
    <a-card title="01 · 全局工具类插件：统一格式化" size="small" class="demo-card" data-demo="formatter">
      <template #extra><a-tag color="blue">app.provide + globalProperties</a-tag></template>
      <p class="section-desc">
        适合金额、日期、数字等无 DOM 依赖的通用工具。插件支持 locale/currency 配置，
        业务组件不需要重复创建 Intl 实例。
      </p>

      <div class="demo-grid">
        <div>
          <label class="field-label" for="amount">输入金额</label>
          <input id="amount" v-model.number="amount" class="text-input" type="number" min="0" />
          <div class="result-list">
            <div>金额（setup）：<strong data-currency>{{ formattedAmount }}</strong></div>
            <div>数字：<strong>{{ formatter.number(amount) }}</strong></div>
            <div>日期（模板 $format）：<strong data-date>{{ $format.date(demoDate) }}</strong></div>
            <div>长文本：<strong>{{ formatter.truncate(description, 16) }}</strong></div>
          </div>
        </div>
        <div>
          <h4>插件定义</h4>
          <pre class="code-block" v-pre>export const formatterPlugin = {
  install(app, options = {}) {
    const formatter = createFormatter(options)
    app.provide(formatterKey, formatter)
    app.config.globalProperties.$format = formatter
  },
}</pre>
          <h4>注册</h4>
          <pre class="code-block" v-pre>app.use(formatterPlugin, {
  locale: 'zh-CN',
  currency: 'CNY',
})</pre>
          <h4>使用</h4>
          <pre class="code-block" v-pre>const formatter = useFormatter()
formatter.currency(12800)
// 模板也可以直接使用：{{ $format.date(date) }}</pre>
        </div>
      </div>
      <ul class="notes">
        <li>功能边界：只转换展示值，不处理接口请求或修改原始数据。</li>
        <li>注意事项：金额计算不要依赖格式化后的字符串；locale 与货币代码应由业务配置统一提供。</li>
      </ul>
    </a-card>

    <!-- Demo 2：指令类插件 -->
    <a-card title="02 · 指令类插件：DOM 行为复用" size="small" class="demo-card" data-demo="directives">
      <template #extra><a-tag color="purple">app.directive</a-tag></template>
      <p class="section-desc">
        把自动聚焦、点击元素外部等底层 DOM 行为封装为指令，业务组件只保留自己的交互状态。
      </p>

      <div class="demo-grid">
        <div>
          <label class="field-label" for="focused-input">v-focus：挂载后自动聚焦</label>
          <input
            id="focused-input"
            v-model="keyword"
            v-focus
            class="text-input"
            data-focus-input
            placeholder="此输入框会自动获得焦点"
          />

          <div v-click-outside="closeDropdown" class="dropdown" data-dropdown>
            <button type="button" class="plain-button" @click="dropdownOpen = !dropdownOpen">
              {{ dropdownOpen ? '收起菜单' : '展开菜单' }}
            </button>
            <div v-if="dropdownOpen" class="dropdown-menu" data-dropdown-menu>
              <button type="button" @click="chooseAction('编辑')">编辑</button>
              <button type="button" @click="chooseAction('复制')">复制</button>
            </div>
          </div>
          <button type="button" class="plain-button outside-button" data-outside>
            我是菜单外部按钮
          </button>
          <p class="hint" data-outside-result>
            外部点击关闭次数：{{ outsideCloseCount }}；最近操作：{{ lastAction }}
          </p>
        </div>
        <div>
          <h4>插件定义与注册</h4>
          <pre class="code-block" v-pre>export const directivePlugin = {
  install(app) {
    app.directive('focus', focus)
    app.directive('click-outside', clickOutside)
  },
}
app.use(directivePlugin)</pre>
          <h4>使用</h4>
          <pre class="code-block" v-pre>&lt;input v-focus /&gt;
&lt;div v-click-outside="closeDropdown"&gt;...&lt;/div&gt;</pre>
        </div>
      </div>
      <ul class="notes">
        <li>功能边界：只复用 DOM 生命周期行为；菜单数据、表单校验等业务状态不放进指令。</li>
        <li>注意事项：外部点击必须清理监听器；Teleport 到别处的 DOM 不属于 el.contains，需要另行判断。</li>
      </ul>
    </a-card>

    <!-- Demo 3：组件封装类插件 -->
    <a-card title="03 · 组件封装类插件：全局 Toast" size="small" class="demo-card" data-demo="toast">
      <template #extra><a-tag color="green">app.component + inject</a-tag></template>
      <p class="section-desc">
        插件注册一个全局 ToastHost 容器，并提供消息服务。容器只放一次，任意组件都能发送消息。
      </p>

      <div class="demo-grid">
        <div>
          <label class="field-label" for="toast-message">消息内容</label>
          <input id="toast-message" v-model="toastMessage" class="text-input" />
          <div class="button-row">
            <a-button type="primary" class="toast-success" @click="showSuccess">成功消息</a-button>
            <a-button class="toast-error" danger @click="showError">持续错误消息</a-button>
            <a-button class="toast-clear" @click="toast.clear()">清空消息</a-button>
          </div>
          <p class="hint" data-toast-count>当前消息：{{ toast.messages.length }} 条</p>
        </div>
        <div>
          <h4>插件定义与注册</h4>
          <pre class="code-block" v-pre>export const toastPlugin = {
  install(app) {
    const toast = createToast()
    app.provide(toastKey, toast)
    app.config.globalProperties.$toast = toast
    app.component('ToastHost', ToastHost)
  },
}
app.use(toastPlugin)</pre>
          <h4>根组件与业务组件</h4>
          <pre class="code-block" v-pre>&lt;ToastHost /&gt;  // 整个应用只放一次
const toast = useToast()
toast.success('保存成功')
toast.error('请检查网络', { duration: 0 })</pre>
        </div>
      </div>
      <ul class="notes">
        <li>功能边界：只负责轻量反馈，不替代需要确认操作的 Modal 或复杂表单弹窗。</li>
        <li>注意事项：duration: 0 的消息必须手动关闭；应用销毁时插件会清理所有计时器。</li>
      </ul>
    </a-card>

    <!-- 全局组件由 toastPlugin 注册；Teleport 会把消息渲染到 body -->
    <ToastHost />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useFormatter } from '@/plugins/formatterPlugin'
import { useToast } from '@/plugins/toastPlugin'

// Demo 1：setup 内通过 inject 使用；模板中则演示 $format 全局属性
const formatter = useFormatter()
const amount = ref(12800)
const demoDate = '2026-12-24T09:30:00'
const description = '全局格式化插件统一处理展示格式，避免各组件重复实现'
const formattedAmount = computed(() => formatter.currency(amount.value))

// Demo 2：指令只触发回调，展开状态与业务操作仍由组件管理
const keyword = ref('')
const dropdownOpen = ref(false)
const outsideCloseCount = ref(0)
const lastAction = ref('暂无')

function closeDropdown() {
  if (!dropdownOpen.value) return
  dropdownOpen.value = false
  outsideCloseCount.value += 1
}

function chooseAction(action) {
  lastAction.value = action
  dropdownOpen.value = false
}

// Demo 3：通过服务 API 发送消息，无需关心 Toast DOM 如何创建和销毁
const toast = useToast()
const toastMessage = ref('订单已保存')

function showSuccess() {
  toast.success(toastMessage.value)
}

function showError() {
  toast.error(toastMessage.value, { duration: 0 })
}

// 离开演示页时清理演示消息，避免污染其他页面
onBeforeUnmount(() => toast.clear())
</script>

<style lang="less" scoped>
.plugin-page {
  max-width: 1060px;
  padding: 24px;
  margin: 0 auto;
}

.demo-card {
  margin-bottom: 18px;
}

.section-desc {
  margin: 0 0 16px;
  font-size: 13px;
  color: @color-text-secondary;
}

.demo-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 22px;
}

h4 {
  margin: 0 0 7px;
  font-size: 13px;
}

.field-label {
  display: block;
  margin-bottom: 7px;
  font-size: 13px;
  font-weight: 600;
}

.text-input {
  width: 100%;
  padding: 7px 10px;
  font: inherit;
  font-size: 13px;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
  outline: none;
}

.text-input:focus {
  border-color: #1677ff;
  box-shadow: 0 0 0 2px rgb(22 119 255 / 12%);
}

.result-list {
  display: grid;
  gap: 9px;
  padding: 14px;
  margin-top: 14px;
  font-size: 13px;
  background: @color-bg-subtle;
  border-radius: @radius-md;
}

.code-block {
  padding: 10px 12px;
  margin: 0 0 12px;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.7;
  background: @color-bg-muted;
  border-radius: @radius-md;
}

.notes {
  padding-left: 18px;
  margin: 14px 0 0;
  font-size: 12px;
  color: @color-text-secondary;
}

.dropdown {
  position: relative;
  display: inline-block;
  margin-top: 18px;
}

.plain-button,
.dropdown-menu button {
  padding: 6px 12px;
  font: inherit;
  font-size: 13px;
  color: #1677ff;
  cursor: pointer;
  background: #fff;
  border: 1px solid #91caff;
  border-radius: @radius-md;
}

.dropdown-menu {
  position: absolute;
  z-index: 5;
  top: calc(100% + 5px);
  left: 0;
  display: grid;
  gap: 5px;
  width: 120px;
  padding: 7px;
  background: #fff;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
  box-shadow: 0 6px 16px rgb(0 0 0 / 10%);
}

.dropdown-menu button {
  text-align: left;
  border: 0;
}

.outside-button {
  margin-left: 10px;
}

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.hint {
  margin: 12px 0 0;
  font-size: 12px;
  color: @color-text-secondary;
}

@media (max-width: 800px) {
  .plugin-page {
    padding: 12px;
  }

  .demo-grid {
    grid-template-columns: 1fr;
  }
}
</style>
