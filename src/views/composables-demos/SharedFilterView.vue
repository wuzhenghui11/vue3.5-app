<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 组合式函数：状态共享 useSharedFilter</a-typography-title>

    <a-typography-paragraph>
      场景类型：<b>状态共享类</b>。<code>useSharedFilter</code> 把列表筛选条件收敛为一个模块级单例，
      两个没有 props / emit 关系的兄弟组件通过各自的 <code>useSharedFilter()</code> 调用共享同一份
      <code>reactive</code> 状态，并通过 <code>watch</code> 自动持久化到本地存储。
    </a-typography-paragraph>

    <a-card title="① 实时效果：两个独立组件同步共享筛选条件" size="small" class="block">
      <div class="panels">
        <SharedFilterPanel />
        <SharedFilterResult />
      </div>
      <p class="hint">
        在左侧修改关键词、分类或勾选「仅看可用项」，右侧列表立即过滤；刷新页面后条件仍会保留。
        组件 A 与组件 B 之间没有任何 props / emit 传递。
      </p>
    </a-card>

    <a-card title="② 组合式函数核心实现" size="small" class="block">
      <pre class="code-block">{{ coreCode }}</pre>
    </a-card>

    <a-card title="③ 组件内调用示例（组件 A / 组件 B）" size="small" class="block">
      <pre class="code-block">{{ usageCode }}</pre>
    </a-card>

    <a-card title="④ 功能说明、适用场景与注意事项" size="small" class="block">
      <ul class="notes">
        <li>
          <b>功能边界：</b>只管理筛选条件的读取、校验、重置与持久化；列表过滤逻辑仍由使用方
          <code>computed</code> 自行决定。
        </li>
        <li>
          <b>适用场景：</b>跨页面/跨组件的全局筛选、用户偏好、购物车摘要、未读计数等需要全局一致的状态。
        </li>
        <li>
          <b>模块单例：</b>状态在模块顶层创建，所有组件共享同一实例；如果业务需要“每个组件独立一份”，
          应把 <code>reactive</code> 放进函数内部而不是模块顶层。
        </li>
        <li>
          <b>单向修改：</b>对外只返回 <code>readonly(state)</code> 与 setter，避免组件直接赋值绕过校验。
        </li>
        <li>
          <b>边界处理：</b>非字符串关键词按空串处理并截断到 30 字；非法分类被忽略；本地存储读写异常均安全降级。
        </li>
      </ul>
    </a-card>
  </div>
</template>

<script setup>
import SharedFilterPanel from '@/components/composables-demos/SharedFilterPanel.vue'
import SharedFilterResult from '@/components/composables-demos/SharedFilterResult.vue'

const coreCode = `import { computed, reactive, readonly, watch } from 'vue'

// 模块级单例：模块只执行一次，所有组件共享同一份状态
const state = reactive({ keyword: '', category: 'all', onlyAvailable: false })

function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) Object.assign(state, JSON.parse(raw))
  } catch {
    // 隐私模式 / 数据损坏：保持默认值
  }
}

const activeConditions = computed(() => {
  const conditions = []
  if (state.keyword.trim()) conditions.push(\`关键词：\${state.keyword.trim()}\`)
  if (state.category !== 'all') conditions.push(\`分类：\${state.category}\`)
  if (state.onlyAvailable) conditions.push('仅看可用')
  return conditions
})

restore()
watch(state, persist, { deep: true })

export function useSharedFilter() {
  return {
    filter: readonly(state),
    activeConditions,
    hasActiveFilter: computed(() => activeConditions.value.length > 0),
    setKeyword(value) {
      state.keyword = typeof value === 'string' ? value.slice(0, 30) : ''
    },
    setCategory(value) {
      if (!['all', 'todo', 'done'].includes(value)) return
      state.category = value
    },
    setOnlyAvailable(value) {
      state.onlyAvailable = Boolean(value)
    },
    resetFilter() {
      Object.assign(state, { keyword: '', category: 'all', onlyAvailable: false })
    },
  }
}`

const usageCode = `<!-- 组件 A：只负责修改筛选条件 -->
<script setup>
import { useSharedFilter } from '@/composables/useSharedFilter'

const { filter, hasActiveFilter, setKeyword, setCategory, setOnlyAvailable, resetFilter } =
  useSharedFilter()
${'<'}/script>

<template>
  <a-input :value="filter.keyword" @update:value="setKeyword" />
  <a-radio-group :value="filter.category" @update:value="setCategory">...</a-radio-group>
  <a-checkbox :checked="filter.onlyAvailable" @update:checked="setOnlyAvailable">
    仅看可用项
  </a-checkbox>
  <a-button :disabled="!hasActiveFilter" @click="resetFilter">重置筛选</a-button>
</template>

<!-- 组件 B：读取同一份共享状态，自行派生过滤结果 -->
<script setup>
import { computed } from 'vue'
import { useSharedFilter } from '@/composables/useSharedFilter'

const { filter, activeConditions } = useSharedFilter()

const filteredItems = computed(() =>
  items.filter((item) => {
    const keyword = filter.keyword.trim().toLowerCase()
    return (
      (!keyword || item.name.toLowerCase().includes(keyword)) &&
      (filter.category === 'all' || item.category === filter.category) &&
      (!filter.onlyAvailable || item.available)
    )
  }),
)
${'<'}/script>`
</script>

<style lang="less" scoped>
.demo {
  max-width: 980px;
  padding: 24px;
  margin: 0 auto;
}

.block {
  margin-bottom: 16px;
}

.panels {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 14px;
}

.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: @color-text-secondary;
}

.code-block {
  padding: 12px 14px;
  margin: 0;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.75;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-md;
}

.notes {
  padding-left: 18px;
  margin: 0;
  line-height: 1.8;
}

.notes li + li {
  margin-top: 6px;
}

@media (max-width: 720px) {
  .panels {
    grid-template-columns: 1fr;
  }
}
</style>
