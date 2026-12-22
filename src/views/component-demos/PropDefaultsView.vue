<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组件基础：数组/对象默认值的工厂函数</a-typography-title>

    <a-typography-paragraph>
      当 prop 的默认值是数组或对象时，应写成<b>工厂函数</b>（<code>default: () => ...</code>）。
      Vue 会为每个组件实例调用一次工厂，返回独立副本；若直接写字面量（如 <code>default: []</code>），
      所有实例共享同一个引用，任意实例的修改都会波及别的实例，产生意外修改与外部副作用。
      <code>defineModel</code> 的默认值同样遵循这一规则。
    </a-typography-paragraph>

    <a-card title="① 两个子组件实例对比（父组件调用可复用子组件）" size="small" class="block">
      <div class="instances">
        <div class="instance instance-a">
          <a-tag color="blue">实例 A</a-tag>
          <PropDefaultsChild v-model:selected="selectedA" />
        </div>
        <div class="instance instance-b">
          <a-tag color="purple">实例 B</a-tag>
          <PropDefaultsChild v-model:selected="selectedB" />
        </div>
      </div>

      <a-typography-paragraph type="secondary" class="tip">
        点击「添加标签 / 等级 +1」：只影响当前实例（工厂默认值各自独立）。
        点击「污染共享数组」：实例 A 与实例 B 会同时变化，因为未包装的
        <code>default: []</code> 指向同一引用。
      </a-typography-paragraph>
    </a-card>

    <a-card title="② 父组件绑定的 defineModel 值（双向同步）" size="small" class="block">
      <a-list size="small">
        <a-list-item>
          <span class="bound-label">实例 A 的 selected：</span>
          <code class="model-bound-a">{{ selectedA ? selectedA.join(' / ') : 'undefined（未传值，子组件使用默认数组）' }}</code>
        </a-list-item>
        <a-list-item>
          <span class="bound-label">实例 B 的 selected：</span>
          <code class="model-bound-b">{{ selectedB ? selectedB.join(' / ') : 'undefined（未传值，子组件使用默认数组）' }}</code>
        </a-list-item>
      </a-list>
      <a-typography-paragraph type="secondary" class="tip">
        父组件未传值时，子组件通过 <code>defineModel</code> 的工厂默认值得到独立数组；
        点击「添加模型项」触发 <code>update:selected</code> 后父组件绑定值同步更新。
        注意：<code>defineModel</code> 带默认值而父组件不传值时，初始会出现父子短暂不同步（文档已提示）。
      </a-typography-paragraph>
    </a-card>

    <a-card title="③ 核心写法" size="small" class="block">
      <pre class="code code-preview">// ✅ defineProps 运行时声明（纯 JavaScript）：数组 / 对象默认值用工厂函数
const props = defineProps({
  tags: { type: Array, default: () => ['vue', 'vite'] },
  profile: { type: Object, default: () => ({ name: '访客', level: 1 }) },
})

// ✅ defineModel 的默认值同样用工厂函数
const selected = defineModel('selected', {
  type: Array,
  default: () => ['默认项'],
})

// ⚠️ withDefaults 只能配合「基于类型」的 defineProps&lt;T&gt;()（TypeScript）
const props = withDefaults(defineProps&lt;{
  tags?: string[]
  profile?: { name: string; level: number }
}&gt;(), {
  tags: () => ['vue', 'vite'],           // 数组 / 对象必须包函数
  profile: () => ({ name: '访客', level: 1 }),
})

// ⚠️ 纯 JavaScript 中不能用 withDefaults：编译报错
// "withDefaults can only be used with type-based defineProps declaration."
// JS 的等价写法就是上面运行时 default 工厂；
// Vue 3.5+ 解构默认值 const { tags = ['vue'] } = defineProps(...) 也会被编译器自动包成工厂

// ❌ 错误：直接写字面量，所有实例共享同一引用
const props = defineProps({
  legacyItems: { type: Array, default: [] },
  config: { type: Object, default: {} },
})</pre>
    </a-card>

    <a-card title="④ 两种写法的区别与潜在陷阱" size="small" class="block">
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
import { ref } from 'vue'
import PropDefaultsChild from '@/components/props-demos/PropDefaultsChild.vue'

// 父组件初始不传值（undefined），让子组件走 defineModel 的工厂默认值
const selectedA = ref()
const selectedB = ref()

const notes = [
  '工厂函数（default: () => [] / () => ({})）：每个实例初始化时调用一次，返回独立引用；实例 A 修改不会影响实例 B。',
  '直接写字面量（default: [] / {}）：所有实例共享定义处同一个引用，任意实例修改都会污染其他实例与后续新挂载实例；Vue 3 不会为此报错或告警，问题静默发生。',
  '工厂函数只保证实例之间独立，不改变「prop 只读」原则：仍不应直接修改 prop 内容，正确做法是通过 emit 或 defineModel 让父组件更新。',
  'withDefaults 是「类型声明 defineProps<T>()」的配套宏，纯 JavaScript 中调用会编译报错；JS 中直接使用运行时 default 工厂，或使用 3.5+ 解构默认值（编译器自动包工厂）。',
  'defineModel 带 default 且父组件不传值时，初始会出现父子不同步（父为 undefined、子用默认值）；在子组件通过 setter 修改后会 emit 更新事件，父组件随之同步。',
  'type 为 Function 的 prop 是特例：default 函数本身就是默认值，不会被当作工厂调用；这与数组/对象的默认值规则相反。',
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

.instances {
  display: grid;
  gap: 12px;
}

.instance {
  display: grid;
  gap: 8px;
}

.instance > .ant-tag {
  justify-self: start;
}

.bound-label {
  font-weight: 600;
}

.tip {
  margin: 12px 0 0;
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
