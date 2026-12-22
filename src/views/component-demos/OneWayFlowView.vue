<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：单向数据流</a-typography-title>

    <a-typography-paragraph>
      父组件是状态的唯一持有者：通过 <code>prop</code> 把值向下传给子组件；
      子组件需要修改时通过 <code>emit</code> 向上发出请求，由父组件更新状态，
      新值再顺着 prop 向下回流。数据始终沿单一方向流动，父子状态同步因此清晰可追踪。
    </a-typography-paragraph>

    <a-card title="① 父组件状态与操作" size="small" class="block">
      <div class="flow-row panel-row">
        <span class="flow-label">父组件 <code>count</code></span>
        <b class="flow-value">{{ count }}</b>
        <span class="flow-arrow">↓ prop 向下传递</span>
      </div>

      <div class="actions">
        <a-button type="primary" @click="updateFromParent(count + 1, '父组件 +1')">
          父组件：+1
        </a-button>
        <a-button @click="updateFromParent(count - 1, '父组件 -1')">父组件：-1</a-button>
        <a-button @click="updateFromParent(0, '父组件重置')">父组件：重置为 0</a-button>
      </div>

      <OneWayFlowChild :count="count" @update:count="onChildUpdate" />
    </a-card>

    <a-card title="② 数据流日志（最近 6 条）" size="small" class="block">
      <a-list size="small" :data-source="logs">
        <template #renderItem="{ item }">
          <a-list-item>
            <span class="log-dir" :class="item.dir">
              {{ item.dir === 'down' ? '↓ 父 → 子 (prop)' : '↑ 子 → 父 (emit)' }}
            </span>
            <span>{{ item.text }}</span>
          </a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-card title="③ 核心写法" size="small" class="block">
      <pre class="code code-preview">&lt;!-- 父组件：状态唯一持有者 --&gt;
&lt;script setup&gt;
import { ref } from 'vue'
const count = ref(0)
function onChildUpdate(next) {
  count.value = next          // 由父组件修改状态
}
&lt;/script&gt;
&lt;template&gt;
  &lt;OneWayFlowChild :count="count" @update:count="onChildUpdate" /&gt;
  &lt;!-- 等价简写：v-model:count="count" --&gt;
&lt;/template&gt;

&lt;!-- 子组件：props 只读，emit 向上请求 --&gt;
&lt;script setup&gt;
defineProps({ count: { type: Number, required: true } })
const emit = defineEmits(['update:count'])
&lt;/script&gt;
&lt;template&gt;
  &lt;span&gt;&#123;&#123; count &#125;&#125;&lt;/span&gt;
  &lt;button @click="emit('update:count', count + 1)"&gt;+1&lt;/button&gt;
&lt;/template&gt;</pre>
    </a-card>

    <a-card title="④ 原理与适用场景" size="small" class="block">
      <a-list size="small" :data-source="notes">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-typography-paragraph type="secondary">
      对比看：<RouterLink to="/component/prop-destructure">解构 prop 的响应性 →</RouterLink>
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import OneWayFlowChild from '@/components/props-demos/OneWayFlowChild.vue'

// 初始值由父组件定义并向下传入
const count = ref(10)
const logs = ref([])

function pushLog(dir, text) {
  logs.value.unshift({ dir, text })
  if (logs.value.length > 6) logs.value.pop()
}

function updateFromParent(next, source) {
  const prev = count.value
  count.value = next
  pushLog('down', `${source}：count ${prev} → ${next}，prop 向下同步到子组件`)
}

function onChildUpdate(next) {
  const prev = count.value
  count.value = next
  pushLog('up', `子组件 emit('update:count', ${next})：父组件 count ${prev} → ${next}，prop 回流`)
}

pushLog('down', `初始渲染：父组件 count = ${count.value} 作为初始值传给子组件`)

const notes = [
  '父组件用 ref 持有唯一数据源，通过 :count="count" 把初始值及后续变化向下传给子组件。',
  'prop 是只读的：子组件直接写 count++ 会触发 Vue 警告，且父组件状态不会同步。',
  '子组件用 defineEmits 声明事件，调用 emit("update:count", 新值) 向上请求修改；父组件在监听回调里更新状态。',
  '状态更新后，新值再次通过 prop 向下回流，子组件自身（含派生值 count * 2）随之实时刷新。',
  ':count + @update:count 的组合可简写为 v-model:count="count"，本质仍是 prop 向下、事件向上。',
  '适用于表单控件、可编辑卡片等需要子父状态联动的场景；若只需展示无需修改，传只读 prop 即可。',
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


.flow-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 12px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-left: 3px solid #1890ff;
  border-radius: @radius-md;
}


.flow-label {
  font-weight: 600;
}


.flow-value {
  font-variant-numeric: tabular-nums;
}


.flow-arrow {
  margin-left: auto;
  color: @color-text-secondary;
  font-size: 12px;
}


.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}


.log-dir {
  display: inline-block;
  min-width: 140px;
  margin-right: 8px;
  font-weight: 600;
}


.log-dir {
&.down {
  color: #1890ff;
}
&.up {
  color: #52c41a;
}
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
