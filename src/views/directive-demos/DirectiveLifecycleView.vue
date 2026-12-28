<template>
  <div class="demo">
    <a-typography-title :level="3">
      Demo · 自定义指令：完整生命周期钩子
    </a-typography-title>

    <a-typography-paragraph>
      指令 <code>v-lifecycle</code> 覆盖了 Vue 3 自定义指令的全部 7 个钩子。通过下方按钮依次执行
      「挂载 → 更新 → 卸载」，观察记录表与控制台输出的调用顺序：
      <code>created → beforeMount → mounted</code>、
      <code>beforeUpdate → updated</code>、
      <code>beforeUnmount → unmounted</code>。
    </a-typography-paragraph>

    <a-card title="① 交互控制与目标元素" size="small" class="block">
      <div class="toolbar">
        <a-button
          type="primary"
          :disabled="isMounted"
          data-hook-mount
          @click="mountTarget"
        >
          挂载目标元素
        </a-button>
        <a-button
          :disabled="!isMounted || !draftContent.trim()"
          data-hook-update
          @click="updateTarget"
        >
          更新目标元素内容
        </a-button>
        <a-button danger :disabled="!isMounted" data-hook-unmount @click="unmountTarget">
          卸载目标元素
        </a-button>
        <a-button :disabled="!records.length" data-hook-clear @click="clearRecords">
          清空记录
        </a-button>
        <a-tag :color="isMounted ? 'green' : 'default'" data-hook-mounted-state>
          {{ isMounted ? '目标元素已挂载' : '目标元素未挂载' }}
        </a-tag>
      </div>

      <div class="toolbar">
        <span class="field-label">下次更新内容：</span>
        <a-input
          v-model:value="draftContent"
          class="draft-input"
          placeholder="输入更新后的目标元素内容"
          data-hook-draft
        />
        <span class="toolbar-tip">
          当前绑定：arg=panel，modifiers=track，value.version={{ contentVersion }}
        </span>
      </div>

      <div class="stage">
        <LifecycleTarget
          v-if="isMounted"
          :content="renderedContent"
          :version="contentVersion"
          :on-log="recordHook"
        />
        <a-empty
          v-else
          description="目标元素已卸载，点击「挂载目标元素」触发 created → beforeMount → mounted"
          data-hook-empty
        />
      </div>
    </a-card>

    <a-card title="② 钩子触发记录（按执行顺序）" size="small" class="block">
      <div class="hook-stats">
        <a-tag
          v-for="hook in LIFECYCLE_HOOKS"
          :key="hook"
          :color="hookColor(hook)"
          :data-hook-count="hook"
        >
          {{ hook }} × {{ hookCounts[hook] }}
        </a-tag>
      </div>

      <div v-if="records.length" class="table-wrap">
        <table class="record-table" data-hook-records>
          <thead>
            <tr>
              <th>顺序</th>
              <th>钩子</th>
              <th>触发时机</th>
              <th>绑定参数信息</th>
              <th>时间戳</th>
              <th>相对开始</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="record in records"
              :key="record.id"
              :data-record-hook="record.hook"
            >
              <td class="col-index">#{{ record.id }}</td>
              <td>
                <a-tag :color="hookColor(record.hook)">{{ record.hook }}</a-tag>
              </td>
              <td>{{ record.timing }}</td>
              <td><code class="detail-code">{{ record.summary }}</code></td>
              <td class="col-time">{{ record.clock }}</td>
              <td class="col-time">+{{ record.relative }}ms</td>
            </tr>
          </tbody>
        </table>
      </div>
      <a-empty
        v-else
        description="暂无钩子记录，点击「挂载目标元素」开始"
        data-hook-no-records
      />

      <p class="hint">
        每次钩子触发时，浏览器控制台也会输出以 <code>[v-lifecycle]</code> 开头的日志，
        包含钩子名称、触发时机、绑定参数（arg / modifiers / value / oldValue）与时间戳。
      </p>
    </a-card>

    <a-card title="③ 七个钩子说明" size="small" class="block">
      <div class="table-wrap">
        <table class="info-table">
          <thead>
            <tr>
              <th>钩子</th>
              <th>触发时机</th>
              <th>典型使用场景</th>
              <th>常用操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="hook in LIFECYCLE_HOOKS" :key="hook">
              <td>
                <a-tag :color="hookColor(hook)">{{ hook }}</a-tag>
              </td>
              <td>{{ HOOK_META[hook].timing }}</td>
              <td>{{ HOOK_META[hook].scene }}</td>
              <td>{{ HOOK_META[hook].usage }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </a-card>

    <a-card title="④ 自定义指令定义与组件使用示例" size="small" class="block">
      <h4 class="code-title">指令定义（src/directives/lifecycleLog.js）</h4>
      <pre class="code-block" data-hook-code>{{ directiveCode }}</pre>

      <h4 class="code-title">本地注册与使用示例</h4>
      <pre class="code-block" data-hook-usage-code>{{ usageCode }}</pre>
    </a-card>

    <a-card title="⑤ 注意事项" size="small" class="block">
      <ul class="notes">
        <li>
          <b>调用顺序：</b>首次挂载依次触发 created → beforeMount → mounted；更新依次触发
          beforeUpdate → updated；卸载依次触发 beforeUnmount → unmounted。
        </li>
        <li>
          <b>created 与 beforeMount 的区别：</b>created 时元素属性 / 事件监听器尚未应用；
          这两个阶段元素都还未插入文档，无法进行尺寸测量，只有 mounted 之后才能访问真实布局。
        </li>
        <li>
          <b>updated 不是首次挂载：</b>只更新响应式内容时才触发；beforeUpdate 中
          <code>binding.value</code> 已是最新值，而 <code>binding.oldValue</code> 保留上一次的绑定值，
          适合做前后对比。
        </li>
        <li>
          <b>避免循环更新：</b>不要在 updated / beforeUpdate 中无条件修改会被组件渲染依赖的响应式状态，
          否则会再次触发更新形成死循环。
        </li>
        <li>
          <b>资源释放：</b>mounted 中绑定的事件监听、定时器、MutationObserver 等，必须在 unmounted
          中清理，否则元素移除后仍会占用内存。
        </li>
        <li>
          <b>更新粒度：</b>示例把目标元素放在独立子组件 <code>LifecycleTarget</code> 中，
          页面日志列表更新不会引起目标组件重新渲染，因此记录表里看到的 beforeUpdate / updated
          只对应真实的 props 变更。
        </li>
      </ul>
    </a-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import LifecycleTarget from '@/components/directive-demos/LifecycleTarget.vue'
import { HOOK_META, LIFECYCLE_HOOKS } from '@/directives/lifecycleLog'

const HOOK_COLORS = {
  created: 'purple',
  beforeMount: 'blue',
  mounted: 'green',
  beforeUpdate: 'orange',
  updated: 'cyan',
  beforeUnmount: 'red',
  unmounted: 'magenta',
}

function hookColor(hook) {
  return HOOK_COLORS[hook] ?? 'default'
}

const sessionStart = typeof performance !== 'undefined' ? performance.now() : 0

const isMounted = ref(false)
const contentVersion = ref(1)
const renderedContent = ref('第一版内容：点击「更新目标元素内容」触发 beforeUpdate → updated')
const draftContent = ref('第二版内容：已通过更新按钮修改')
const records = ref([])
let recordId = 0

/** 指令回调：把钩子信息转成页面记录，附上执行顺序号、时间戳与相对开始耗时 */
function recordHook(payload) {
  records.value.push({
    id: ++recordId,
    hook: payload.hook,
    timing: payload.timing,
    summary: payload.summary,
    clock: payload.clock,
    relative: Math.max(0, Math.round((payload.perf - sessionStart) * 10) / 10),
  })
}

const hookCounts = computed(() => {
  const counts = {}
  for (const hook of LIFECYCLE_HOOKS) counts[hook] = 0
  for (const record of records.value) {
    counts[record.hook] = (counts[record.hook] ?? 0) + 1
  }
  return counts
})

function mountTarget() {
  isMounted.value = true
}

function unmountTarget() {
  isMounted.value = false
}

function updateTarget() {
  const next = draftContent.value.trim()
  if (!isMounted.value || !next) return
  contentVersion.value += 1
  renderedContent.value = next
}

function clearRecords() {
  records.value = []
  recordId = 0
}

const directiveCode = `import { HOOK_META, formatClockTime } from '@/directives/lifecycleLog'

// 统一上报：控制台输出 + 调用绑定值里的 onLog 回调
function report(hook, el, binding) {
  const detail = {
    arg: binding.arg ?? null,
    modifiers: Object.keys(binding.modifiers ?? {}),
    value: stripCallbacks(binding.value),
    oldValue: stripCallbacks(binding.oldValue),
  }
  const at = Date.now()
  console.log(
    \`[v-lifecycle] \${hook} | 时机：\${HOOK_META[hook].timing} | 时间：\${formatClockTime(at)}\`,
    detail,
  )
  binding.value?.onLog?.({ hook, timing: HOOK_META[hook].timing, detail, at })
}

export const vLifecycle = {
  // created：元素属性 / 事件监听器应用之前，仅能读取绑定信息
  created(el, binding) {
    report('created', el, binding)
  },
  // beforeMount：元素即将插入父节点，DOM 尚未挂载
  beforeMount(el, binding) {
    report('beforeMount', el, binding)
  },
  // mounted：元素已挂载，可访问真实 DOM、绑定原生事件
  mounted(el, binding) {
    report('mounted', el, binding)
  },
  // beforeUpdate：组件更新前，value 已最新、DOM 仍是旧内容
  beforeUpdate(el, binding) {
    report('beforeUpdate', el, binding)
  },
  // updated：组件与子组件更新完成，DOM 已同步
  updated(el, binding) {
    report('updated', el, binding)
  },
  // beforeUnmount：元素即将移除，此时仍可访问 DOM
  beforeUnmount(el, binding) {
    report('beforeUnmount', el, binding)
  },
  // unmounted：元素已移除，应在此清理事件监听、定时器、观察器
  unmounted(el, binding) {
    report('unmounted', el, binding)
  },
}`

const usageCode = `// LifecycleTarget.vue（<script setup>）：导入 v 开头的变量即可作为本地指令使用
import { vLifecycle } from '@/directives/lifecycleLog'

defineProps({ content: String, version: Number, onLog: Function })

// 模板：使用参数 :panel、修饰符 .track 与对象类型的绑定值
<div v-lifecycle:panel.track="{ label: '演示目标元素', version, onLog }">
  {{ content }}
</div>

// DirectiveLifecycleView.vue：通过 v-if 控制挂载/卸载，通过 props 触发更新
<LifecycleTarget
  v-if="isMounted"
  :content="renderedContent"
  :version="contentVersion"
  :on-log="recordHook"
/>`
</script>

<style lang="less" scoped>
.demo {
  max-width: 1040px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  align-items: center;
  margin-bottom: 12px;
}

.field-label {
  font-size: 13px;
  color: @color-text-secondary;
}

.draft-input {
  width: 300px;
}

.toolbar-tip {
  font-size: 12px;
  color: @color-text-secondary;
}

.stage {
  margin-top: 4px;
}

.hook-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.table-wrap {
  overflow-x: auto;
}

.record-table,
.info-table {
  width: 100%;
  font-size: 13px;
  border-collapse: collapse;
}

.record-table {
  min-width: 920px;
}

.info-table {
  min-width: 820px;
}

.record-table th,
.record-table td,
.info-table th,
.info-table td {
  padding: 9px 10px;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid @color-border-light;
}

.record-table th,
.info-table th {
  font-size: 12px;
  color: @color-text-secondary;
  background: @color-bg-subtle;
}

.record-table tbody tr:last-child td,
.info-table tbody tr:last-child td {
  border-bottom: 0;
}

.col-index {
  font-variant-numeric: tabular-nums;
  color: @color-text-secondary;
}

.col-time {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.detail-code {
  font-size: 12px;
  line-height: 1.7;
  word-break: break-all;
}

.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: @color-text-secondary;
}

.code-title {
  margin: 0 0 8px;
  font-size: 13px;
}

.code-block {
  padding: 12px 14px;
  margin: 0 0 14px;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.75;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.code-block:last-child {
  margin-bottom: 0;
}

.notes {
  padding-left: 18px;
  margin: 0;
  line-height: 1.8;
}

.notes li + li {
  margin-top: 6px;
}
</style>
