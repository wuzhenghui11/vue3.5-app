<script setup>
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import MenuItems from './components/nav/MenuItems.vue'

const route = useRoute()
const router = useRouter()

// ---------------- 菜单配置 ----------------
// 菜单展开状态持久化使用的 key
const OPEN_KEYS_STORAGE_KEY = 'vue-app:menu-open-keys'
// 分组菜单默认是否展开：true = 默认展开
const DEFAULT_EXPANDED = true

/** 把路径片段转成可读标题，如 key-aliases -> Key Aliases */
function prettify(segment) {
  return segment
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** 判断一条路由是否需要出现在菜单中 */
function isMenuRoute(record) {
  if (!record.path) return false
  if (record.meta?.hidden) return false // 显式标记为隐藏的路由
  if (record.name === 'not-found') return false // 404 路由
  if (record.path.includes('*')) return false // 通配路由
  if (record.path.includes(':')) return false // 带动态参数的路由不放进静态菜单
  return true
}

/** 把扁平路由表按路径层级组装成菜单树 */
function buildMenuTree(records) {
  const tree = []

  for (const record of records) {
    if (!isMenuRoute(record)) continue

    const segments = record.path.split('/').filter(Boolean)

    // 根路由 '/'
    if (segments.length === 0) {
      let home = tree.find((node) => node.path === '/')
      if (!home) {
        home = { path: '/', label: record.meta?.title || 'Home', route: record, children: [] }
        tree.unshift(home)
      }
      home.route = record
      home.label = record.meta?.title || home.label
      continue
    }

    let level = tree
    let current = null
    let accumulated = ''

    for (const segment of segments) {
      accumulated += `/${segment}`
      current = level.find((node) => node.path === accumulated)
      if (!current) {
        current = { path: accumulated, label: prettify(segment), route: null, children: [] }
        level.push(current)
      }
      level = current.children
    }

    current.route = record
    if (record.meta?.title) current.label = record.meta.title
  }

  return tree
}

const menuTree = buildMenuTree(router.getRoutes())

const activePath = computed(() => route.path)

// ---------------- 展开状态（含本地记忆） ----------------
function collectGroupPaths(nodes, acc = []) {
  for (const node of nodes) {
    if (node.children.length > 0) {
      acc.push(node.path)
      collectGroupPaths(node.children, acc)
    }
  }
  return acc
}

const groupPaths = collectGroupPaths(menuTree)
const groupPathSet = new Set(groupPaths)

// 自身带页面的分组：选中时要落到「总览」子项上
function flattenNodes(nodes, acc = []) {
  for (const node of nodes) {
    acc.push(node)
    flattenNodes(node.children, acc)
  }
  return acc
}

const ownRouteGroupPaths = new Set(
  flattenNodes(menuTree)
    .filter((node) => node.route && node.children.length > 0)
    .map((node) => node.path),
)

function loadOpenKeys() {
  try {
    const raw = localStorage.getItem(OPEN_KEYS_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter((item) => typeof item === 'string')
  } catch {
    return null
  }
}

function persistOpenKeys(keys) {
  try {
    localStorage.setItem(OPEN_KEYS_STORAGE_KEY, JSON.stringify(keys))
  } catch {
    // 隐私模式等场景写入失败时忽略，不影响交互
  }
}

const openKeys = ref(loadOpenKeys() ?? (DEFAULT_EXPANDED ? groupPaths : []))

// 初始化时也写入一次，保证「默认展开」同样被记忆
watch(openKeys, (keys) => persistOpenKeys(keys), { deep: true, immediate: true })

// 选中项：分组自身有页面时，映射到对应的「总览」子项
const selectedKeys = computed(() => {
  const path = activePath.value
  return [ownRouteGroupPaths.has(path) ? `${path}__self` : path]
})

// ---------------- 响应式：窄屏收起侧栏 ----------------
const collapsed = ref(false)

function syncCollapsedByWidth() {
  if (typeof window !== 'undefined' && window.innerWidth < 992) {
    collapsed.value = true
  }
}
syncCollapsedByWidth()

// 路由变化时：自动展开所在分组，窄屏下收起侧栏
watch(
  () => route.path,
  (path) => {
    const segments = path.split('/').filter(Boolean)
    let accumulated = ''
    const ancestors = []
    for (const segment of segments) {
      accumulated += `/${segment}`
      if (accumulated !== path && groupPathSet.has(accumulated)) {
        ancestors.push(accumulated)
      }
    }

    const missing = ancestors.filter((key) => !openKeys.value.includes(key))
    if (missing.length > 0) {
      openKeys.value = [...openKeys.value, ...missing]
    }

    syncCollapsedByWidth()
  },
)
</script>

<template>
  <a-layout class="app-layout">
    <a-layout-sider
      v-model:collapsed="collapsed"
      :trigger="null"
      collapsible
      :width="248"
      :collapsed-width="0"
      theme="light"
      class="app-sider"
    >
      <div class="app-brand">Vue 3.5 Demo</div>

      <a-menu
        v-model:openKeys="openKeys"
        :selected-keys="selectedKeys"
        mode="inline"
        theme="light"
        class="app-menu"
      >
        <MenuItems :nodes="menuTree" />
      </a-menu>
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="app-header">
        <a-button
          type="text"
          class="app-trigger"
          aria-label="打开 / 关闭菜单"
          :aria-expanded="String(!collapsed)"
          @click="collapsed = !collapsed"
        >
          ☰
        </a-button>
        <a-typography-text strong>Vue 3.5 Demo</a-typography-text>
      </a-layout-header>

      <a-layout-content class="app-content">
        <RouterView />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
}

.app-sider {
  border-right: 1px solid #f0f0f0;
}

.app-brand {
  padding: 16px 24px;
  font-size: 15px;
  font-weight: 600;
  color: #1677ff;
  white-space: nowrap;
  overflow: hidden;
}

.app-menu {
  border-inline-end: none;
}

.app-menu :deep(a) {
  color: inherit;
}

.app-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.app-trigger {
  font-size: 16px;
}

.app-content {
  padding: 24px;
}

@media (max-width: 575px) {
  .app-content {
    padding: 16px;
  }
}
</style>
