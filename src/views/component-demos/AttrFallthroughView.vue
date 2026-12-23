<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：Attribute 透传</a-typography-title>

    <a-typography-paragraph>
      <code>MyButton</code> 只声明了 <code>label</code>、<code>badge</code> 两个 props 和
      <code>click</code> 事件；写在 <code>MyButton</code> 上的其余属性和未声明事件会进入
      <code>$attrs</code>，并沿着唯一根节点 <code>BaseButton</code> 自动向下透传。
    </a-typography-paragraph>

    <a-card title="① 两条核心规则" size="small" class="block">
      <ol class="rule-list">
        <li>
          <b>已声明的 props / emits 会被 MyButton 自动消费：</b>
          它们不会出现在 <code>useAttrs()</code> 返回的透传属性集合中，也不会到达 BaseButton。
        </li>
        <li>
          <b>未消费的 attributes 会自动透传到根节点 BaseButton：</b>
          其中符合 BaseButton props 声明规则的属性（如 <code>variant</code>、<code>size</code>、
          <code>disabled</code>）会成为 BaseButton 的 props；其余保留在 BaseButton 的
          <code>$attrs</code> 中。
        </li>
      </ol>
      <a-typography-paragraph type="secondary" class="tip">
        打开浏览器控制台可看到 <code>[MyButton]</code> 与 <code>[BaseButton]</code>
        的对比日志：前者标注被消费 / 被透传的键，后者展示最终接收结果。
      </a-typography-paragraph>
    </a-card>

    <a-card title="② 父组件使用示例（同时验证声明与未声明内容）" size="small" class="block">
      <div class="toolbar">
        <span class="toolbar-label">父组件状态：</span>
        <a-radio-group v-model:value="variant" size="small">
          <a-radio-button value="primary">variant: primary</a-radio-button>
          <a-radio-button value="ghost">variant: ghost</a-radio-button>
        </a-radio-group>
        <a-radio-group v-model:value="size" size="small">
          <a-radio-button value="small">size: small</a-radio-button>
          <a-radio-button value="medium">size: medium</a-radio-button>
          <a-radio-button value="large">size: large</a-radio-button>
        </a-radio-group>
        <a-switch
          v-model:checked="disabled"
          checked-children="disabled"
          un-checked-children="可用"
        />
      </div>

      <div class="passed-grid">
        <div class="passed-box consumed">
          <div class="box-title">MyButton 已显式声明（被消费，不透传）</div>
          <ul class="passed-list">
            <li>
              <code>label="提交表单"</code>
              → 声明 prop，在 MyButton 的按钮文字中消费
            </li>
            <li>
              <code>badge="已声明"</code>
              → 声明 prop，在 MyButton 内部渲染为角标
            </li>
            <li>
              <code>@click="onDeclaredClick"</code>
              → 声明 emits <code>click</code>，监听器不会进入 <code>$attrs</code>
            </li>
          </ul>
        </div>
        <div class="passed-box forwarded">
          <div class="box-title">未在 MyButton 声明（自动透传到 BaseButton）</div>
          <ul class="passed-list">
            <li>
              <code>variant="{{ variant }}"</code>、<code>size="{{ size }}"</code>、
              <code>:disabled="{{ disabled }}"</code>
              → 匹配 BaseButton 的 props
            </li>
            <li>
              <code>class="parent-custom-class"</code>、<code>title="..."</code>、
              <code>data-role="demo-submit"</code>
              → 保留为 BaseButton 的 attrs
            </li>
            <li>
              <code>@custom-ping="onUndeclaredCustomPing"</code>
              → 未声明事件，成为 <code>attrs.onCustomPing</code>
            </li>
          </ul>
        </div>
      </div>

      <div class="instance">
        <MyButton
          label="提交表单"
          badge="已声明"
          :variant="variant"
          :size="size"
          :disabled="disabled"
          class="parent-custom-class"
          title="未声明的 title 属性：已从 MyButton 透传到 BaseButton 的原生按钮"
          data-role="demo-submit"
          @click="onDeclaredClick"
          @custom-ping="onUndeclaredCustomPing"
        />
      </div>

      <div class="event-summary">
        <a-tag color="blue">MyButton emit('click')：{{ clickCount }} 次</a-tag>
        <a-tag color="purple">透传事件 custom-ping：{{ customPingCount }} 次</a-tag>
      </div>

      <div class="event-log">
        <div class="box-title">事件日志（最近 6 条）</div>
        <div v-if="!logs.length" class="empty">
          点击 BaseButton 的主按钮触发声明事件 @click，或点击「触发透传事件
          custom-ping」验证未声明事件透传。
        </div>
        <div v-for="item in logs" :key="item.id" class="log-item">
          <a-tag :color="item.color">{{ item.title }}</a-tag>
          <span class="log-detail">{{ item.detail }}</span>
        </div>
      </div>
    </a-card>

    <a-card title="③ 核心写法" size="small" class="block">
      <pre class="code">// 父组件：同时传入声明内容、未声明属性、声明事件与未声明事件
&lt;MyButton
  label="提交表单"
  badge="已声明"
  variant="primary"
  size="large"
  :disabled="false"
  class="parent-custom-class"
  title="透传 title"
  data-role="demo-submit"
  @click="onDeclaredClick"
  @custom-ping="onUndeclaredCustomPing"
/&gt;

// MyButton.vue：只消费 label / badge 与 click
const props = defineProps({
  label: String, // 已被消费：不进入 $attrs
  badge: String, // 已被消费：不进入 $attrs
})
const emit = defineEmits(['click']) // 父级 @click 已被消费：不会透传
const attrs = useAttrs()
// attrs 中只剩：variant、size、disabled、class、title、data-role、onCustomPing
// 唯一根节点 BaseButton 会自动接收这些剩余 attrs

// BaseButton.vue：符合声明的属性成为 props
defineProps({
  variant: String,
  size: String,
  disabled: Boolean,
})
const attrs = useAttrs()
const emit = defineEmits(['click'])
// variant / size / disabled 已变成 props；
// class / title / data-role 保留在 attrs；
// onCustomPing 是 MyButton 未声明、自动透传过来的事件监听器</pre>
    </a-card>

    <a-card title="④ 验证要点" size="small" class="block">
      <a-list size="small" :data-source="notes">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import MyButton from '@/components/attrs-demos/MyButton.vue'

const variant = ref('primary')
const size = ref('large')
const disabled = ref(false)

const clickCount = ref(0)
const customPingCount = ref(0)
const logs = ref([])
let logId = 0

function pushLog(title, color, detail) {
  logs.value.unshift({
    id: ++logId,
    title,
    color,
    detail,
  })
  if (logs.value.length > 6) logs.value.pop()
}

// @click 已在 MyButton 的 emits 中声明：监听器被 MyButton 消费后由 emit 重新发出
function onDeclaredClick(payload) {
  clickCount.value += 1
  const detail = `收到 MyButton emit('click')：${payload?.source ?? '未知来源'}（${payload?.at ?? ''}）。这是声明事件，不是 $attrs 透传。`
  console.log('[Parent] 收到声明事件 @click：', payload)
  pushLog('声明事件 @click', 'blue', detail)
}

// @custom-ping 未在 MyButton 的 emits 中声明：作为 attrs 透传到 BaseButton 后被触发
function onUndeclaredCustomPing(payload) {
  customPingCount.value += 1
  const detail = `收到透传事件 custom-ping：${payload?.source ?? '未知来源'}（${payload?.at ?? ''}）。该监听器不在 MyButton 的 attrs.onClick 中，而是 attrs.onCustomPing。`
  console.log('[Parent] 收到由 BaseButton 触发的透传事件 custom-ping：', payload)
  pushLog('透传事件 @custom-ping', 'purple', detail)
}

const notes = [
  'MyButton 的 label、badge 已在 defineProps 中声明，@click 已在 defineEmits 中声明，三者都会被当前组件消费，不会出现在 useAttrs() 中。',
  'variant、size、disabled 未在 MyButton 声明，但符合 BaseButton 的 props 声明规则，因此通过自动透传成为 BaseButton 的 props，而不是 BaseButton 的 attrs。',
  'class、title、data-role 既不是 MyButton 的 props，也不是 BaseButton 的 props，因此保留在 BaseButton 的 $attrs 中，并绑定到原生 button 上。',
  '未在 MyButton.emits 中声明的 @custom-ping 会被当成 onCustomPing 属性透传，BaseButton 可以通过 attrs.onCustomPing 主动调用父组件的监听器。',
  '只有单个根节点且 inheritAttrs 为默认值 true 时才会自动透传；多根节点或 inheritAttrs: false 需要显式 v-bind="$attrs"。',
  '声明事件被消费不等于事件消失：本 demo 中 MyButton 监听 BaseButton 的 click 后再 emit("click")，所以父组件仍能收到事件，但该监听器从未进入透传 attrs。',
]
</script>

<style lang="less" scoped>
.demo {
  max-width: 900px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.rule-list {
  padding-left: 20px;
  margin: 0;
  line-height: 1.8;
}

.rule-list li + li {
  margin-top: 6px;
}

.tip {
  margin: 12px 0 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px dashed @demo-border;
}

.toolbar-label {
  font-size: 13px;
  font-weight: 600;
}

.passed-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.passed-box {
  padding: 10px 12px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-left: 3px solid #1677ff;
  border-radius: @radius-md;
}

.passed-box.forwarded {
  border-left-color: #722ed1;
}

.box-title {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
}

.passed-list {
  padding-left: 18px;
  margin: 0;
  font-size: 12px;
  line-height: 1.8;
}

.passed-list code,
.rule-list code,
.event-log code {
  padding: 1px 5px;
  background: @color-bg-muted;
  border-radius: @radius-sm;
}

.instance {
  padding: 16px;
  margin-bottom: 12px;
  background: @color-white;
  border: 1px solid @color-border-light;
  border-radius: @radius-lg;
}

.event-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.event-log {
  padding: 10px 12px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.log-item {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: baseline;
  padding: 6px 0;
  font-size: 12px;
  line-height: 1.6;
  border-top: 1px dashed @color-border-light;
}

.log-detail {
  flex: 1;
  min-width: 200px;
  overflow-wrap: anywhere;
}

.empty {
  font-size: 12px;
  line-height: 1.7;
  color: @color-text-secondary;
}

.code {
  padding: 12px;
  margin: 0;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.75;
  background: @color-bg-muted;
  border-radius: @radius-md;
}

// 父组件传入的 class 通过透传 attrs 落到 BaseButton 内部的原生 button 上
:deep(.parent-custom-class) {
  box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.2);
}

@media (max-width: 720px) {
  .demo {
    padding: 12px;
  }

  .passed-grid {
    grid-template-columns: 1fr;
  }
}
</style>
