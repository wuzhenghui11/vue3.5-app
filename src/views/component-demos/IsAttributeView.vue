<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：is 属性</a-typography-title>

    <a-typography-paragraph>
      <code>:is</code> 用来动态决定渲染哪个<b>组件</b>或哪个<b>原生标签</b>。
      它必须写在 <code>&lt;component&gt;</code> 上（或在原生元素上只能配合
      <code>&lt;component&gt;</code> 使用），值是组件对象或已注册的组件名。
    </a-typography-paragraph>

    <a-card title="① 基础动态切换：<component :is>" size="small" class="block">
      <div class="actions">
        <a-button-group>
          <a-button
            v-for="item in options"
            :key="item.key"
            :type="item.key === activeKey ? 'primary' : 'default'"
            @click="activeKey = item.key"
          >
            {{ item.label }}
          </a-button>
        </a-button-group>
      </div>

      <!-- KeepAlive 开启时缓存组件实例，关闭时切换即销毁重建 -->
      <KeepAlive v-if="keepAlive">
        <component :is="activeOption.comp" :title="activeOption.title" />
      </KeepAlive>
      <component v-else :is="activeOption.comp" :title="activeOption.title" />

      <a-checkbox v-model:checked="keepAlive" class="keep-alive">
        启用 KeepAlive（保留各组件内部状态）
      </a-checkbox>

      <a-typography-paragraph type="secondary">
        先点几次「组件内部 +1」再切换：不启用 KeepAlive 时，切走再切回来计数会归零（组件被销毁重建）；
        启用后各组件实例被缓存，切回来计数仍在。这也是动态组件最常见的坑。
      </a-typography-paragraph>
    </a-card>

    <a-card title="② 用 is 替换原生标签" size="small" class="block">
      <div class="actions">
        <a-radio-group v-model:value="activeTag">
          <a-radio-button value="h3">h3</a-radio-button>
          <a-radio-button value="h4">h4</a-radio-button>
          <a-radio-button value="p">p</a-radio-button>
        </a-radio-group>
      </div>

      <!-- 字符串匹配不到已注册组件时，会按原生标签渲染 -->
      <component :is="activeTag" class="tag-preview">
        当前渲染的原生标签：{{ activeTag }}
      </component>

      <a-typography-paragraph type="secondary">
        注意：<code>&lt;div is="p"&gt;</code> 这种写法在 Vue 3 中<b>不会</b>替换标签，
        必须通过 <code>&lt;component :is="'p'"&gt;</code>。字符串是原生标签名时按 DOM 元素渲染。
      </a-typography-paragraph>
    </a-card>

    <a-card title="③ 与条件渲染的对应关系：v-if 链 vs :is" size="small" class="block">
      <div class="actions">
        <a-radio-group v-model:value="mode">
          <a-radio-button value="profile">资料卡</a-radio-button>
          <a-radio-button value="stats">统计面板</a-radio-button>
          <a-radio-button value="todo">待办清单</a-radio-button>
        </a-radio-group>
      </div>

      <div class="compare">
        <div class="col">
          <div class="col-title">v-if / v-else-if / v-else</div>
          <ProfileCard v-if="mode === 'profile'" title="v-if 版 · 资料卡" />
          <StatsPanel v-else-if="mode === 'stats'" title="v-if 版 · 统计面板" />
          <TodoList v-else title="v-if 版 · 待办清单" />
        </div>

        <div class="col">
          <div class="col-title">&lt;component :is&gt; 版</div>
          <component :is="statusComp" :title="`is 版 · ${modeLabel}`" />
        </div>
      </div>

      <a-typography-paragraph type="secondary">
        两者渲染结果一致。分支较少时 <code>v-if</code> 更直观；分支多、组件类型需要动态计算
        （如从配置表/后端返回的类型映射）时，<code>:is</code> 只需维护一张映射表，更简洁。
      </a-typography-paragraph>
    </a-card>

    <a-card title="④ 使用说明与常见坑点" size="small" class="block">
      <a-list size="small" :data-source="pitfalls">
        <template #renderItem="{ item }">
          <a-list-item>{{ item }}</a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-card title="核心写法" size="small" class="block">
      <pre class="code">&lt;!-- 动态组件：值是导入的组件对象（script setup 推荐） --&gt;
&lt;component :is="currentComp" :title="title" /&gt;

const currentComp = computed(() =&gt; compMap[mode.value])

&lt;!-- 字符串：必须是已注册的组件名，否则按原生标签渲染 --&gt;
&lt;component :is="'my-comp'" /&gt;

&lt;!-- 替换原生标签：必须用 &lt;component&gt; --&gt;
&lt;component :is="'h3'"&gt;标题&lt;/component&gt;

&lt;!-- 保留切换时的组件状态 --&gt;
&lt;KeepAlive&gt;
  &lt;component :is="currentComp" /&gt;
&lt;/KeepAlive&gt;</pre>
    </a-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ProfileCard from '@/components/is-demos/ProfileCard.vue'
import StatsPanel from '@/components/is-demos/StatsPanel.vue'
import TodoList from '@/components/is-demos/TodoList.vue'

// 三个示例组件：结构简单、各自拥有内部状态，便于观察切换行为
const options = [
  { key: 'profile', label: '资料卡', comp: ProfileCard, title: '组件 A · 资料卡' },
  { key: 'stats', label: '统计面板', comp: StatsPanel, title: '组件 B · 统计面板' },
  { key: 'todo', label: '待办清单', comp: TodoList, title: '组件 C · 待办清单' },
]

// ① 基础动态组件切换
const activeKey = ref('profile')
const keepAlive = ref(false)

const activeOption = computed(
  () => options.find((item) => item.key === activeKey.value) ?? options[0],
)

// ② 动态原生标签
const activeTag = ref('h3')

// ③ 条件渲染映射：把状态映射成组件
const mode = ref('profile')
const modeLabel = computed(
  () => options.find((item) => item.key === mode.value)?.label ?? '未知',
)
const statusComp = computed(
  () => options.find((item) => item.key === mode.value)?.comp ?? TodoList,
)

// ④ 注意事项
const pitfalls = [
  '必须写在 <component> 上：<div is="xxx"> 不会替换标签，也不会渲染组件。',
  '字符串值必须是已注册的组件名；script setup 中导入的组件建议直接用组件对象，避免命名不一致。',
  '未注册的字符串会被当成原生标签渲染（例如 <my-comp> 变成未知元素），同时控制台出现告警。',
  '动态切换默认销毁旧组件、重建新组件，内部状态会丢失；需要保留时用 <KeepAlive> 包裹。',
  '不同组件的 props 契约可能不同，:is 切换前要保证传入的 props 对目标组件合法。',
  '组件对象不要放进 reactive/ref 深层响应式转换中，必要时用 markRaw 或 shallowRef，避免无谓的性能开销与告警。',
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

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.keep-alive {
  margin-top: 12px;
}

.tag-preview {
  margin: 0;
  padding: 12px;
  background: @color-bg-subtle;
  border-radius: @radius-md;
}

.compare {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.col {
  flex: 1 1 280px;
  min-width: 0;
}

.col-title {
  margin-bottom: 8px;
  font-size: 13px;
  color: @color-text-secondary;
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
