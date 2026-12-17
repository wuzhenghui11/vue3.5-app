<script setup>
import { computed, h, onUnmounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

// ---------------- 菜单折叠配置 ----------------
// 折叠状态持久化到 localStorage 使用的 key
const COLLAPSE_STORAGE_KEY = 'vue-app:menu-collapsed'
// 子菜单默认是否展开：true = 默认展开，false = 默认折叠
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

/**
 * 把扁平的路由表按路径层级组装成菜单树。
 * 例如 /computed/basic 会自动挂到 /computed 节点下面，
 * 即使 /computed 本身没有对应路由，也会生成一个分组节点。
 */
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

    // 逐段下沉，按需创建分组节点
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

    // 路径末尾的节点绑定真实路由信息
    current.route = record
    if (record.meta?.title) current.label = record.meta.title
  }

  return tree
}

// 自动读取项目中已注册的所有路由
const menuTree = buildMenuTree(router.getRoutes())

// 当前访问路径，用于菜单高亮
const activePath = computed(() => route.path)

// ---------------- 折叠状态（含本地记忆） ----------------

/** 收集所有「有子菜单」的分组路径 */
function collectGroupPaths(nodes, acc = []) {
  for (const node of nodes) {
    if (node.children.length > 0) {
      acc.push(node.path)
      collectGroupPaths(node.children, acc)
    }
  }
  return acc
}

/** 从 localStorage 读取折叠过的分组路径；没有记录时返回 null */
function loadCollapsed() {
  try {
    const raw = localStorage.getItem(COLLAPSE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter((item) => typeof item === 'string')
  } catch {
    return null
  }
}

/** 把折叠状态写回 localStorage */
function persistCollapsed(paths) {
  try {
    localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(paths))
  } catch {
    // 隐私模式等场景下写入可能失败，忽略即可，不影响交互
  }
}

// 已有记忆优先，其次使用默认配置
const collapsed = ref(
  loadCollapsed() ?? (DEFAULT_EXPANDED ? [] : collectGroupPaths(menuTree)),
)

/** 切换某个分组菜单的折叠状态 */
function toggleGroup(path) {
  collapsed.value = collapsed.value.includes(path)
    ? collapsed.value.filter((item) => item !== path)
    : [...collapsed.value, path]

  persistCollapsed(collapsed.value)
}

// ---------------- 响应式：窄屏抽屉式侧边栏 ----------------
const menuOpen = ref(false)

// 切换路由后自动收起抽屉，避免遮挡内容
const removeAfterEach = router.afterEach(() => {
  menuOpen.value = false
})
onUnmounted(removeAfterEach)

/**
 * 递归渲染多级菜单。
 * 用渲染函数实现组件自引用，从而支持任意层级的嵌套路由。
 */
const MenuLevel = {
  name: 'MenuLevel',
  props: {
    nodes: { type: Array, required: true },
    activePath: { type: String, required: true },
    collapsed: { type: Array, required: true },
    toggle: { type: Function, required: true },
  },
  setup(props) {
    const isActive = (node) => {
      // 有子菜单的分组节点用前缀匹配，叶子节点要求完全一致
      if (node.children.length > 0) {
        return props.activePath === node.path || props.activePath.startsWith(`${node.path}/`)
      }
      return props.activePath === node.path
    }

    return () =>
      h(
        'ul',
        { class: 'menu-level' },
        props.nodes.map((node) => {
          const active = isActive(node)
          const hasChildren = node.children.length > 0
          const isCollapsed = hasChildren && props.collapsed.includes(node.path)

          // 主入口：有路由时是链接，仅作分组时是切换按钮
          const main = node.route
            ? h(
                RouterLink,
                { to: node.path, class: ['menu-link', { active, group: hasChildren }] },
                () => node.label,
              )
            : h(
                'button',
                {
                  type: 'button',
                  class: ['menu-link', 'menu-group-toggle', { active }],
                  'aria-expanded': String(!isCollapsed),
                  onClick: () => props.toggle(node.path),
                },
                node.label,
              )

          // 折叠触发器
          const caret = hasChildren
            ? h(
                'button',
                {
                  type: 'button',
                  class: ['menu-caret', { collapsed: isCollapsed }],
                  'aria-expanded': String(!isCollapsed),
                  'aria-label': `${isCollapsed ? '展开' : '折叠'}：${node.label}`,
                  onClick: (event) => {
                    // 仅切换折叠，不触发路由跳转
                    event.preventDefault()
                    event.stopPropagation()
                    props.toggle(node.path)
                  },
                },
                '▾',
              )
            : null

          // 子菜单：用 grid 行高过渡实现平滑折叠动画（250ms）
          const children = hasChildren
            ? h('div', { class: ['menu-collapse', { collapsed: isCollapsed }] }, [
                h('div', { class: 'menu-collapse-inner' }, [
                  h(MenuLevel, {
                    nodes: node.children,
                    activePath: props.activePath,
                    collapsed: props.collapsed,
                    toggle: props.toggle,
                  }),
                ]),
              ])
            : null

          return h(
            'li',
            { key: node.path, class: 'menu-node', 'data-path': node.path },
            [h('div', { class: 'menu-item' }, [main, caret]), children],
          )
        }),
      )
  },
}
</script>

<template>
  <div class="app-layout">
    <button
      class="app-menu-toggle"
      type="button"
      aria-label="打开 / 关闭菜单"
      :aria-expanded="String(menuOpen)"
      @click="menuOpen = !menuOpen"
    >
      ☰
    </button>

    <aside class="app-sidebar" :class="{ open: menuOpen }">
      <div class="app-brand">Vue 3.5 Demo</div>
      <nav class="app-menu">
        <MenuLevel
          :nodes="menuTree"
          :active-path="activePath"
          :collapsed="collapsed"
          :toggle="toggleGroup"
        />
      </nav>
    </aside>

    <main class="app-content">
      <RouterView />
    </main>
  </div>
</template>

<style>
/* 根布局：左侧固定宽度菜单 + 右侧内容区 */
.app-layout {
  display: flex;
  min-height: 100vh;
}

.app-sidebar {
  flex: none;
  width: 240px;
  box-sizing: border-box;
  height: 100vh;
  position: sticky;
  top: 0;
  overflow-y: auto;
  padding: 16px 12px;
  background: #fafafa;
  border-right: 1px solid #ececec;
}

.app-brand {
  padding: 0 10px 14px;
  font-size: 15px;
  font-weight: 700;
  color: #1d7a46;
  letter-spacing: 0.5px;
}

.app-content {
  flex: 1;
  min-width: 0;
}

/* 窄屏下的菜单开关，桌面端隐藏 */
.app-menu-toggle {
  display: none;
}

/* ---------- 菜单 ---------- */
.app-menu .menu-level {
  list-style: none;
  margin: 0;
  padding: 0;
}

/* 菜单行：主入口 + 折叠触发器 */
.app-menu .menu-item {
  display: flex;
  align-items: center;
}

.app-menu .menu-link {
  display: block;
  flex: 1;
  min-width: 0;
  padding: 7px 10px;
  margin: 1px 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.4;
  text-align: left;
  color: #333;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.app-menu .menu-link:hover {
  background: #eef6f1;
  color: #1d7a46;
}

/* 分组标题（没有对应页面，仅作为层级标题，点击可折叠） */
.app-menu .menu-group-toggle {
  padding-top: 10px;
  padding-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #999;
  letter-spacing: 0.5px;
}

/* 折叠触发器 */
.app-menu .menu-caret {
  flex: none;
  width: 24px;
  height: 24px;
  margin-left: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #999;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition:
    transform 0.25s ease,
    background-color 0.15s ease,
    color 0.15s ease;
}

.app-menu .menu-caret:hover {
  background: #eef6f1;
  color: #1d7a46;
}

/* 折叠时箭头转向右侧 */
.app-menu .menu-caret.collapsed {
  transform: rotate(-90deg);
}

.app-menu .menu-link:focus-visible,
.app-menu .menu-caret:focus-visible {
  outline: 2px solid #42b883;
  outline-offset: 1px;
}

/* ---------- 折叠动画：250ms，grid 行高过渡 ---------- */
.app-menu .menu-collapse {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 250ms ease;
}

.app-menu .menu-collapse.collapsed {
  grid-template-rows: 0fr;
}

.app-menu .menu-collapse-inner {
  overflow: hidden;
  min-height: 0;
  /* 子级缩进 + 辅助竖线，形成层级感 */
  margin: 2px 0 2px 8px;
  padding-left: 12px;
  border-left: 1px dashed #e0e0e0;
}

/* 当前路由高亮 */
.app-menu .menu-link.active {
  background: #42b883;
  color: #fff;
  font-weight: 600;
}

/* 同时是分组父级时，用浅色高亮，避免和叶子项抢视觉焦点 */
.app-menu .menu-link.group.active {
  background: #eaf7ee;
  color: #1d7a46;
}

/* 无路由的分组标题命中当前路径时只变色 */
.app-menu .menu-group-toggle.active {
  background: transparent;
  color: #1d7a46;
}

/* ---------- 响应式：窄屏改为抽屉式侧边栏 ---------- */
@media (max-width: 768px) {
  .app-layout {
    display: block;
  }

  .app-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 20;
    width: 240px;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
    box-shadow: 2px 0 10px rgba(0, 0, 0, 0.08);
  }

  .app-sidebar.open {
    transform: translateX(0);
  }

  .app-menu-toggle {
    position: fixed;
    top: 12px;
    left: 12px;
    z-index: 21;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: 1px solid #ddd;
    border-radius: 6px;
    background: #fff;
    color: #333;
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
  }

  .app-content {
    padding-top: 56px;
  }
}
</style>
