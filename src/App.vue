<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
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
// 是否处于窄屏：窄屏下侧栏改为覆盖式，内容区不再让出宽度
const isMobile = ref(false)
// 面包屑折叠使用更小的断点，避免普通桌面窗口（如 800px）丢失中间层级
const isNarrowScreen = ref(false)
let wasMobile = false

function syncCollapsedByWidth() {
  if (typeof window === 'undefined') return
  const mobile = window.innerWidth < 992
  isMobile.value = mobile
  isNarrowScreen.value = window.innerWidth < 768
  // 只在「刚进入窄屏」时自动收起，避免用户手动展开后被反复压回
  if (mobile && !wasMobile) {
    collapsed.value = true
  }
  wasMobile = mobile
}

syncCollapsedByWidth()

onMounted(() => {
  window.addEventListener('resize', syncCollapsedByWidth)
})

onUnmounted(() => {
  window.removeEventListener('resize', syncCollapsedByWidth)
})

// ---------------- 侧栏宽度拖拽 ----------------
const SIDER_WIDTH_KEY = 'vue-app:sider-width'
const SIDER_MIN_WIDTH = 200
const SIDER_MAX_WIDTH = 500
const SIDER_DEFAULT_WIDTH = 248

/** 读取本地保存的宽度，并夹在合法区间内 */
function loadSiderWidth() {
  try {
    const raw = localStorage.getItem(SIDER_WIDTH_KEY)
    if (raw === null || raw === '') return SIDER_DEFAULT_WIDTH
    const saved = Number(raw)
    if (Number.isFinite(saved)) {
      return Math.min(SIDER_MAX_WIDTH, Math.max(SIDER_MIN_WIDTH, saved))
    }
  } catch {
    // 隐私模式等场景下 localStorage 不可用，回退默认值
  }
  return SIDER_DEFAULT_WIDTH
}

const siderWidth = ref(loadSiderWidth())
let resizing = false
let resizeStartX = 0
let resizeStartWidth = 0

function clampWidth(width) {
  return Math.min(SIDER_MAX_WIDTH, Math.max(SIDER_MIN_WIDTH, width))
}

function persistSiderWidth() {
  try {
    localStorage.setItem(SIDER_WIDTH_KEY, String(siderWidth.value))
  } catch {
    // 写入失败不影响使用
  }
}

function onResizeMove(event) {
  if (!resizing) return
  siderWidth.value = clampWidth(resizeStartWidth + (event.clientX - resizeStartX))
}

function stopResize() {
  if (!resizing) return
  resizing = false
  document.body.classList.remove('is-resizing-sider')
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
  persistSiderWidth()
}

function startResize(event) {
  if (isMobile.value || collapsed.value) return
  resizing = true
  resizeStartX = event.clientX
  resizeStartWidth = siderWidth.value
  document.body.classList.add('is-resizing-sider')
  // 监听挂到 window，拖到侧栏外也不会中断
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', stopResize)
  window.addEventListener('pointercancel', stopResize)
}

/** 键盘调整（←/→），便于无障碍使用 */
function nudgeWidth(delta) {
  siderWidth.value = clampWidth(siderWidth.value + delta)
  persistSiderWidth()
}

onUnmounted(() => {
  // 组件卸载时兜底清理拖拽监听
  resizing = false
  document.body.classList.remove('is-resizing-sider')
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
})

// ---------------- 面包屑 ----------------
// 复用菜单树中的节点标题（分组的 label、页面的 meta.title）
const menuNodeMap = new Map(flattenNodes(menuTree).map((node) => [node.path, node]))

const breadcrumbs = computed(() => {
  const currentPath = route.path

  // 首页只有一级
  if (currentPath === '/') {
    return [{ path: '/', title: route.meta?.title || '首页', clickable: false }]
  }

  const crumbs = [{ path: '/', title: '首页', clickable: true }]
  const segments = currentPath.split('/').filter(Boolean)
  let accumulated = ''

  segments.forEach((segment, index) => {
    accumulated += `/${segment}`
    const isLast = index === segments.length - 1
    // 用 resolve 判断该层级是否真的有页面（如 /list 这种纯分组没有页面）
    const resolved = router.resolve(accumulated)
    const known = resolved.matched.length > 0 && resolved.name !== 'not-found'
    const node = menuNodeMap.get(accumulated)

    const title = isLast
      ? route.meta?.title || node?.label || prettify(segment)
      : node?.label || resolved.meta?.title || prettify(segment)

    crumbs.push({
      path: accumulated,
      title,
      // 最后一级不可点击；没有实际页面的分组也不可点击
      clickable: known && !isLast,
    })
  })

  // 窄屏只保留「首页 + 当前页」，省略中间层级，避免挤压换行
  if (isNarrowScreen.value && crumbs.length > 2) {
    return [crumbs[0], crumbs[crumbs.length - 1]]
  }

  return crumbs
})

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

// ---------------- 内容区横向滚动 ----------------
/**
 * 原生 overflow-x: auto 已支持触控板横向手势、Shift + 滚轮与触摸滑动。
 * 这里补充「普通鼠标滚轮 → 横向滚动」：仅在内容确实横向溢出、
 * 且尚未滚到边界时接管；到达边界后不阻止默认行为，页面仍可正常纵向滚动。
 */
function onContentWheel(event) {
  const el = event.currentTarget
  if (!el || event.ctrlKey || event.metaKey) return

  const maxScroll = el.scrollWidth - el.clientWidth
  if (maxScroll <= 0) return // 没有横向溢出时保持原生滚动

  // 触控板横向手势、Shift + 滚轮交给浏览器原生处理
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey) return

  const reachedStart = event.deltaY < 0 && el.scrollLeft <= 0
  const reachedEnd = event.deltaY > 0 && el.scrollLeft >= maxScroll
  if (reachedStart || reachedEnd) return

  event.preventDefault()
  el.scrollLeft = Math.max(0, Math.min(maxScroll, el.scrollLeft + event.deltaY))
}
</script>

<template>
  <a-layout class="app-layout">
    <a-layout-sider
      v-model:collapsed="collapsed"
      :trigger="null"
      collapsible
      :width="siderWidth"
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

    <!-- 拖拽手柄：固定在侧栏右边缘，拖动实时调整宽度 -->
    <div
      v-if="!collapsed && !isMobile"
      class="sider-resizer"
      :style="{ left: `${siderWidth}px` }"
      role="separator"
      aria-orientation="vertical"
      aria-label="拖动调整侧边栏宽度"
      :aria-valuenow="siderWidth"
      :aria-valuemin="SIDER_MIN_WIDTH"
      :aria-valuemax="SIDER_MAX_WIDTH"
      tabindex="0"
      @pointerdown.prevent="startResize"
      @keydown.left.prevent="nudgeWidth(-8)"
      @keydown.right.prevent="nudgeWidth(8)"
    ></div>

    <a-layout
      class="app-main"
      :class="{ 'is-collapsed': collapsed || isMobile }"
      :style="{ marginLeft: collapsed || isMobile ? '0px' : `${siderWidth}px` }"
    >
      <a-layout-header class="app-header">
        <a-button
          type="text"
          class="app-trigger"
          aria-label="打开 / 关闭菜单"
          :aria-expanded="String(!collapsed)"
          @click="collapsed = !collapsed"
        >
          <!-- 用 SVG 绘制三条横线：不受字体上下留白影响，hover 切换背景时也不会偏移 -->
          <svg
            class="trigger-icon"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        </a-button>
        <a-typography-text strong>Vue 3.5 Demo</a-typography-text>
      </a-layout-header>

      <!-- 面包屑：根据当前路由层级自动生成（a-breadcrumb 根元素自带 nav 语义） -->
      <div class="app-breadcrumb-bar">
        <a-breadcrumb separator="›" aria-label="面包屑导航">
          <a-breadcrumb-item v-for="(crumb, index) in breadcrumbs" :key="crumb.path">
            <RouterLink v-if="crumb.clickable" :to="crumb.path" class="crumb-link">
              {{ crumb.title }}
            </RouterLink>
            <span
              v-else
              class="crumb-text"
              :class="{ 'crumb-current': index === breadcrumbs.length - 1 }"
              :aria-current="index === breadcrumbs.length - 1 ? 'page' : undefined"
            >
              {{ crumb.title }}
            </span>
          </a-breadcrumb-item>
        </a-breadcrumb>
      </div>

      <a-layout-content class="app-content">
        <!-- 横向滚动容器：只有内容超宽时才出现横向滚动条 -->
        <div class="app-scroll" @wheel="onContentWheel">
          <RouterView />
        </div>
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  background: #f5f5f5;
}

/* 竖屏全屏、独立滚动的侧边栏 */
.app-sider {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  height: 100vh;
  overflow-y: auto;
  overflow-x: hidden;
  /* 滚动到边界时不把滚动传递给页面主体 */
  overscroll-behavior: contain;
  z-index: 100;
  border-right: 1px solid #f0f0f0;
  scrollbar-gutter: stable;
}

/* 内容区为固定侧栏让出宽度（宽度由内联样式实时驱动） */
.app-main {
  min-width: 0;
  min-height: 100vh;
  transition: margin-left 0.2s;
}

/* 侧栏拖拽手柄：贴右侧边缘，悬停显示 col-resize 与高亮线 */
.sider-resizer {
  position: fixed;
  top: 0;
  bottom: 0;
  width: 8px;
  cursor: col-resize;
  transform: translateX(-50%);
  z-index: 101;
  touch-action: none;
}

.sider-resizer::after {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  content: '';
  background: transparent;
  transform: translateX(-50%);
  transition: background-color 0.2s;
}

.sider-resizer:hover::after,
.sider-resizer:focus-visible::after {
  background: #8c8c8c;
}

/* 窄屏展开时以浮层形式覆盖内容 */
@media (max-width: 991px) {
  .app-sider:not(.ant-layout-sider-collapsed) {
    box-shadow: 2px 0 12px rgba(0, 0, 0, 0.12);
  }
}

/* 面包屑：不改变原有内容区内边距，仅在其上方占一条窄栏 */
.app-breadcrumb-bar {
  padding: 12px 24px 0;
  overflow: hidden;
}

.app-breadcrumb-bar :deep(.ant-breadcrumb) {
  overflow: hidden;
  font-size: 14px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.app-breadcrumb-bar :deep(.ant-breadcrumb-separator) {
  color: #bfbfbf;
}

.crumb-link {
  color: #1677ff;
}

.crumb-link:hover {
  color: #4096ff;
}

.crumb-text {
  color: #595959;
}

/* 最后一级：当前页面，弱化且不可点击 */
.crumb-current {
  color: #8c8c8c;
  cursor: default;
}

@media (max-width: 575px) {
  .app-breadcrumb-bar {
    padding: 8px 16px 0;
  }

  .app-breadcrumb-bar :deep(.ant-breadcrumb) {
    font-size: 13px;
  }
}

.app-brand {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 16px 24px;
  font-size: 15px;
  font-weight: 600;
  color: #1677ff;
  white-space: nowrap;
  overflow: hidden;
  background: #fff;
}

/*
 * 关闭菜单自带的右边框：antd 的 .ant-menu-light.ant-menu-root.ant-menu-inline
 * 权重为 3 个类，单写 .app-menu 会被覆盖，导致菜单深色边框与侧栏边框叠加，
 * 视觉上比顶部栏的 1px 分割线更粗更深。这里提高权重确保覆盖生效。
 */
.app-sider .app-menu {
  border-inline-end: none;
}

.app-menu :deep(a) {
  color: inherit;
}

.app-header {
  /* 吸附在视口顶部：页面滚动时导航栏不消失 */
  position: sticky;
  top: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.app-trigger {
  /* 用 flex 居中替代基线对齐，消除图标上下偏移 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

/* SVG 图标：block 级 + 固定尺寸，避免基线对齐和字体度量带来的偏移 */
.trigger-icon {
  display: block;
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  vertical-align: middle;
}

.app-content {
  padding: 24px;
}

/* 横向滚动容器：只在子元素超宽时出现滚动条，内边距由外层 .app-content 保持 */
.app-scroll {
  overflow-x: auto;
  /* 横向滚动到边界时不传递滚动，避免带动页面 */
  overscroll-behavior-x: contain;
  /* Firefox 滚动条样式 */
  scrollbar-width: thin;
  scrollbar-color: #bfbfbf #f0f0f0;
}

/* WebKit 滚动条样式，与 Ant Design 风格保持一致 */
.app-scroll::-webkit-scrollbar {
  height: 8px;
}

.app-scroll::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 4px;
}

.app-scroll::-webkit-scrollbar-thumb {
  background: #bfbfbf;
  border-radius: 4px;
}

.app-scroll::-webkit-scrollbar-thumb:hover {
  background: #8c8c8c;
}

@media (max-width: 575px) {
  .app-content {
    padding: 16px;
  }
}
</style>

<style>
/* 作用于 body 的拖拽状态样式：scoped 样式无法直接命中 body，因此放在非 scoped 块 */
body.is-resizing-sider {
  cursor: col-resize;
  /* 拖拽期间禁止选中文本，避免拖出蓝色选区 */
  user-select: none;
}

/* 拖拽时关闭过渡，让内容区实时跟手，松手后恢复过渡 */
body.is-resizing-sider .app-main {
  transition: none;
}

/* 拖拽过程中指示线同样保持灰色（与 hover 一致） */
body.is-resizing-sider .sider-resizer::after {
  background: #8c8c8c;
}
</style>
