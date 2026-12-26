import { computed, reactive, readonly, watch } from 'vue'

/**
 * 状态共享类组合式函数：跨组件共享同一份列表筛选状态。
 *
 * 设计要点：
 * 1. 状态定义在模块顶层（模块单例），模块只执行一次，因此所有调用
 *    useSharedFilter() 的组件拿到的是同一个 reactive 对象，天然同步。
 * 2. 对外只暴露 readonly 状态 + 显式 setter，避免组件直接修改状态造成数据流混乱。
 * 3. 使用 watch 自动持久化到 localStorage；读写都做 try/catch 降级，隐私模式不报错。
 */

/** 允许的筛选分类白名单，setter 用它做参数校验 */
export const FILTER_CATEGORIES = Object.freeze(['all', 'todo', 'done'])

const STORAGE_KEY = 'vue-app:composables-shared-filter'
const MAX_KEYWORD_LENGTH = 30
const DEFAULT_FILTER = Object.freeze({
  keyword: '',
  category: 'all',
  onlyAvailable: false,
})

// ---------------- 模块级单例状态 ----------------
const state = reactive({ ...DEFAULT_FILTER })

/** 参数校验：非字符串一律按空串处理，并限制最大长度 */
function sanitizeKeyword(value) {
  return typeof value === 'string' ? value.slice(0, MAX_KEYWORD_LENGTH) : ''
}

/** 启动时从本地存储恢复筛选条件，任何异常都安全降级为默认值 */
function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return

    state.keyword = sanitizeKeyword(parsed.keyword)
    if (FILTER_CATEGORIES.includes(parsed.category)) state.category = parsed.category
    state.onlyAvailable = parsed.onlyAvailable === true
  } catch {
    // localStorage 不可用或 JSON 内容损坏：保持默认筛选，不影响页面使用
  }
}

/** 写入本地存储；超出配额或隐私模式写入失败时静默忽略 */
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state }))
  } catch {
    // 持久化失败不影响内存中的共享状态
  }
}

restore()
// 模块级 watch 不需要手动停止：随模块生命周期存在，任何组件修改筛选都会触发持久化
watch(state, persist, { deep: true })

// ---------------- 派生状态（computed） ----------------
const activeConditions = computed(() => {
  const conditions = []
  const keyword = state.keyword.trim()
  if (keyword) conditions.push(`关键词：${keyword}`)
  if (state.category !== 'all') conditions.push(`分类：${state.category}`)
  if (state.onlyAvailable) conditions.push('仅看可用')
  return conditions
})

const hasActiveFilter = computed(() => activeConditions.value.length > 0)

// ---------------- 显式修改方法 ----------------
function setKeyword(value) {
  state.keyword = sanitizeKeyword(value)
}

function setCategory(value) {
  // 非法分类直接忽略，不把脏数据写入共享状态
  if (!FILTER_CATEGORIES.includes(value)) return
  state.category = value
}

function setOnlyAvailable(value) {
  state.onlyAvailable = Boolean(value)
}

function resetFilter() {
  Object.assign(state, DEFAULT_FILTER)
}

/**
 * 在任意组件中调用即可访问同一份筛选状态。
 * @returns {{
 *   filter: Readonly<{ keyword: string, category: string, onlyAvailable: boolean }>,
 *   activeConditions: import('vue').ComputedRef<string[]>,
 *   hasActiveFilter: import('vue').ComputedRef<boolean>,
 *   setKeyword: (value: string) => void,
 *   setCategory: (value: string) => void,
 *   setOnlyAvailable: (value: boolean) => void,
 *   resetFilter: () => void,
 * }}
 */
export function useSharedFilter() {
  return {
    filter: readonly(state),
    activeConditions,
    hasActiveFilter,
    setKeyword,
    setCategory,
    setOnlyAvailable,
    resetFilter,
  }
}
