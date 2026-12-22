<script setup>
import { computed, ref, watch, provide, onMounted, onUnmounted } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { theme as antdTheme } from 'ant-design-vue'
import MenuItems from './components/nav/MenuItems.vue'
import SourceLinks from './components/nav/SourceLinks.vue'
import {
  THEMES,
  THEME_KEYS,
  THEME_LABELS,
  THEME_MENU_GROUPS,
  TOGGLE_THEME_KEYS,
} from './theme/themes'

const route = useRoute()
const router = useRouter()

// ---------------- 主题（日间 / 夜间 / 暖阳 / 护眼模式） ----------------
const THEME_STORAGE_KEY = 'vue-app:theme-mode'
// 最近一次非护眼主题：关闭护眼模式时恢复到该主题
const LAST_THEME_STORAGE_KEY = 'vue-app:last-theme'
const EYE_CARE_THEME = 'eyeCare'

/** 读取本地保存的主题偏好，非法值回退日间模式 */
function loadThemeMode() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (THEME_KEYS.includes(saved)) return saved
  } catch {
    // 隐私模式下本地存储不可用，按日间模式处理
  }
  return 'light'
}

/** 读取护眼模式之前使用的主题，供关闭护眼模式时恢复 */
function loadLastTheme() {
  try {
    const saved = localStorage.getItem(LAST_THEME_STORAGE_KEY)
    if (THEME_KEYS.includes(saved) && saved !== EYE_CARE_THEME) return saved
  } catch {
    // 隐私模式下本地存储不可用，按日间模式处理
  }
  return 'light'
}

const themeMode = ref(loadThemeMode())
const lastTheme = ref(loadLastTheme())
const currentTheme = computed(() => THEMES[themeMode.value])
const isDark = computed(() => themeMode.value === 'dark')
const eyeCareEnabled = computed(() => themeMode.value === EYE_CARE_THEME)

/**
 * 日间 / 夜间是基础主题，只由顶部切换按钮负责（两个方向互相切换）。
 * 处于扩展主题（如暖阳）时，按钮回到日间，避免和扩展主题的选择逻辑互相干扰。
 */
const baseToggleTarget = computed(() => (themeMode.value === 'light' ? 'dark' : 'light'))
const baseToggleLabel = computed(() => `切换到${THEME_LABELS[baseToggleTarget.value]}模式`)

// ---------------- 扩展主题菜单（暖阳及后续新增主题） ----------------
// 菜单项完全由 THEME_MENU_GROUPS 驱动，新增主题无需改动模板结构
const extraThemeKeySet = new Set(THEME_MENU_GROUPS.flatMap((group) => group.themes))

/** 当前处于扩展主题时高亮对应菜单项，基础主题下不高亮任何项 */
const selectedExtraThemeKeys = computed(() =>
  extraThemeKeySet.has(themeMode.value) ? [themeMode.value] : [],
)

const themeMenuLabel = '更多主题色'

function onThemeMenuSelect({ key }) {
  // 开关型主题（护眼）：与系统设置共用 setEyeCare，点击在启用 / 关闭之间切换，
  // 关闭时恢复启用前的主题，保证顶部菜单与设置页状态始终一致。
  if (TOGGLE_THEME_KEYS.has(key)) {
    setEyeCare(!eyeCareEnabled.value)
    return
  }
  if (themeMode.value !== key) setTheme(key)
}

// 头部「外部文档」菜单：点击菜单项（在新标签页打开链接）后收起菜单
const externalMenuOpen = ref(false)

function onExternalMenuClick() {
  externalMenuOpen.value = false
}

// antd 组件通过算法 / token 切换主题；自定义样式通过 body 上的主题类切换
const themeConfig = computed(() => ({
  algorithm:
    currentTheme.value.algorithm === 'dark'
      ? antdTheme.darkAlgorithm
      : antdTheme.defaultAlgorithm,
  token: currentTheme.value.token,
}))

/**
 * 把主题 palette 写成 body 上的 CSS 变量，作为内容区 / 卡片 / 列表等自定义样式
 * 的统一「主题定义值」。切换主题时同步刷新，无需手动刷新页面。
 * 变量清单固定，切换时整体覆盖；卸载时统一移除。
 */
const THEME_CSS_VAR_KEYS = [
  'bg-layout',
  'bg-container',
  'bg-hover',
  'bg-selected',
  'bg-selected-hover',
  'text',
  'text-secondary',
  'text-muted',
  'border',
  'border-secondary',
  'scroll-thumb',
  'scroll-track',
]

function applyThemeCssVars(mode) {
  if (typeof document === 'undefined') return
  const palette = THEMES[mode]?.palette
  if (!palette) return
  const varMap = {
    'bg-layout': palette.bgLayout,
    'bg-container': palette.bgContainer,
    'bg-hover': palette.bgHover,
    'bg-selected': palette.bgSelected,
    'bg-selected-hover': palette.bgSelectedHover,
    text: palette.text,
    'text-secondary': palette.textSecondary,
    'text-muted': palette.textMuted,
    border: palette.border,
    'border-secondary': palette.borderSecondary,
    'scroll-thumb': palette.scrollThumb,
    'scroll-track': palette.scrollTrack,
  }
  for (const key of THEME_CSS_VAR_KEYS) {
    document.body.style.setProperty(`--theme-${key}`, varMap[key])
  }
}

function clearThemeCssVars() {
  if (typeof document === 'undefined') return
  for (const key of THEME_CSS_VAR_KEYS) {
    document.body.style.removeProperty(`--theme-${key}`)
  }
}

function applyThemeClass(mode) {
  if (typeof document === 'undefined') return
  document.body.classList.remove('theme-dark', 'theme-warm', 'theme-eye-care', 'theme-eye-green')
  const cssClass = THEMES[mode]?.cssClass
  if (cssClass) document.body.classList.add(cssClass)
  applyThemeCssVars(mode)
}

// 首屏同步应用，避免先渲染日间再闪一下
applyThemeClass(themeMode.value)

function setTheme(mode) {
  themeMode.value = mode
  applyThemeClass(mode)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
    // 记录最近一次非护眼主题，供关闭护眼模式时恢复
    if (mode !== EYE_CARE_THEME) {
      lastTheme.value = mode
      localStorage.setItem(LAST_THEME_STORAGE_KEY, mode)
    }
  } catch {
    // 写入失败不影响切换本身
  }
}

function toggleTheme() {
  setTheme(baseToggleTarget.value)
}

/**
 * 护眼模式开关：开启时切入护眼主题，关闭时恢复到最近一次非护眼主题。
 * 其他主题入口（顶部按钮 / 扩展主题菜单）选择主题时会自动离开护眼模式，互不冲突。
 */
function setEyeCare(enabled) {
  if (enabled) {
    if (!eyeCareEnabled.value) setTheme(EYE_CARE_THEME)
  } else if (eyeCareEnabled.value) {
    setTheme(lastTheme.value)
  }
}

// 系统设置页通过 inject 读取 / 切换主题，避免跨层级传参
provide('themeSettings', { themeMode, eyeCareEnabled, setEyeCare })

onUnmounted(() => {
  // 卸载时清理全局类，避免影响其他页面/测试
  if (typeof document !== 'undefined') {
    document.body.classList.remove('theme-dark', 'theme-warm', 'theme-eye-care', 'theme-eye-green')
    clearThemeCssVars()
  }
})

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

// ---------------- 回到顶部 ----------------
const contentRef = ref(null)
const showBackToTop = ref(false)
let contentEl = null

/** 根据内容区滚动容器的 scrollTop 控制回到顶部按钮显隐 */
function updateBackToTop() {
  showBackToTop.value = (contentEl?.scrollTop ?? 0) > 0
}

function scrollToTop() {
  if (!contentEl) return
  try {
    if (typeof contentEl.scrollTo === 'function') {
      contentEl.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
  } catch {
    // 运行环境未实现 scrollTo 时回退为直接置顶
  }
  contentEl.scrollTop = 0
  updateBackToTop()
}

onMounted(() => {
  const raw = contentRef.value
  const resolved = raw?.$el ?? raw
  contentEl = resolved instanceof HTMLElement ? resolved : document.querySelector('.app-content')
  if (contentEl) {
    contentEl.addEventListener('scroll', updateBackToTop, { passive: true })
    updateBackToTop()
  }
})

onUnmounted(() => {
  if (contentEl) contentEl.removeEventListener('scroll', updateBackToTop)
  contentEl = null
})
</script>

<template>
  <a-config-provider :theme="themeConfig">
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

        <!-- 外部文档入口：头部菜单首位，链接指向中文站点并在新标签页打开 -->
        <a-dropdown
          v-model:open="externalMenuOpen"
          trigger="hover"
          :mouse-enter-delay="0"
          :mouse-leave-delay="0.15"
          placement="bottomRight"
          overlay-class-name="external-links-overlay"
        >
          <a-button
            type="text"
            class="external-links-trigger"
            title="外部文档"
            aria-label="外部文档"
            aria-haspopup="menu"
            :aria-expanded="String(externalMenuOpen)"
          >
            <svg
              class="header-icon"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M6.3 9.7 9.7 6.3M5.2 5.6 6.8 4a2.5 2.5 0 0 1 3.5 3.5L8.7 9.1M10.8 10.4 9.2 12a2.5 2.5 0 0 1-3.5-3.5l1.6-1.6"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linecap="round"
                fill="none"
              />
            </svg>
          </a-button>

          <template #overlay>
            <a-menu :selectable="false" class="external-links-menu" @click="onExternalMenuClick">
              <a-menu-item key="vue-docs" class="external-link-item">
                <a
                  class="external-link"
                  href="https://cn.vuejs.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Vue 官方文档（中文站点，在新标签页打开）"
                >
                  <span class="external-link-text">Vue 官方文档</span>
                  <svg
                    class="external-link-icon"
                    viewBox="0 0 16 16"
                    width="12"
                    height="12"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M9.5 3H13v3.5M13 3 7.5 8.5M12 9.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h2.5"
                      stroke="currentColor"
                      stroke-width="1.3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      fill="none"
                    />
                  </svg>
                </a>
              </a-menu-item>
              <a-menu-item key="ant-design-vue-docs" class="external-link-item">
                <a
                  class="external-link"
                  href="https://antdv.com/docs/vue/introduce-cn/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Ant Design Vue 组件库文档（中文站点，在新标签页打开）"
                >
                  <span class="external-link-text">Ant Design Vue 组件库</span>
                  <svg
                    class="external-link-icon"
                    viewBox="0 0 16 16"
                    width="12"
                    height="12"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M9.5 3H13v3.5M13 3 7.5 8.5M12 9.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h2.5"
                      stroke="currentColor"
                      stroke-width="1.3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      fill="none"
                    />
                  </svg>
                </a>
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <!-- 基础主题：一键在日间 / 夜间之间切换（扩展主题下点击回到日间） -->
        <a-button
          type="text"
          class="theme-toggle"
          :title="baseToggleLabel"
          :aria-label="baseToggleLabel"
          :aria-pressed="String(isDark)"
          @click="toggleTheme"
        >
          <!-- 图标表示「下一次要切换到的主题」，均用 SVG 保证几何居中 -->
          <svg
            v-if="themeMode === 'light'"
            class="theme-icon"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M10.7 2.4a6 6 0 1 0 3 9.7 5 5 0 0 1-3-9.7Z"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linejoin="round"
              fill="none"
            />
          </svg>
          <svg
            v-else-if="themeMode === 'dark'"
            class="theme-icon"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.4" fill="none" />
            <path
              d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.05 3.05l1.13 1.13M11.82 11.82l1.13 1.13M12.95 3.05l-1.13 1.13M4.18 11.82l-1.13 1.13"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
            />
          </svg>
          <!-- 护眼模式 → 日间：眼睛图标，提示关闭护眼并回到日间 -->
          <svg
            v-else-if="themeMode === 'eyeCare'"
            class="theme-icon"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M1.6 8S3.9 3.9 8 3.9 14.4 8 14.4 8 12.1 12.1 8 12.1 1.6 8 1.6 8Z"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linejoin="round"
              fill="none"
            />
            <circle cx="8" cy="8" r="2.1" stroke="currentColor" stroke-width="1.3" fill="none" />
          </svg>
          <!-- 暖阳 → 日间：日出图标（地平线 + 半个太阳） -->
          <svg
            v-else
            class="theme-icon"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M2 12h12M4.5 12a3.5 3.5 0 0 1 7 0M8 2.5v2M3.2 5.2l1.4 1.4M12.8 5.2l-1.4 1.4"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
              fill="none"
            />
          </svg>
        </a-button>

        <!-- 扩展主题入口：独立于日间 / 夜间，菜单项由 THEME_MENU_GROUPS 驱动 -->
        <a-dropdown trigger="click" placement="bottomRight" overlay-class-name="theme-menu-overlay">
          <a-button
            type="text"
            class="theme-menu-trigger"
            :title="themeMenuLabel"
            :aria-label="themeMenuLabel"
            aria-haspopup="menu"
          >
            <!-- 调色盘图标：表达「更多主题色」 -->
            <svg
              class="theme-icon"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M8 1.8a6.2 6.2 0 1 0 0 12.4h1a1.4 1.4 0 0 0 0-2.8h-.5a1.2 1.2 0 0 1 0-2.4h2.3a2.9 2.9 0 0 0 2.9-2.9A5.9 5.9 0 0 0 8 1.8Z"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linejoin="round"
                fill="none"
              />
              <circle cx="5.3" cy="6" r=".9" fill="currentColor" />
              <circle cx="8" cy="4.4" r=".9" fill="currentColor" />
              <circle cx="10.7" cy="6" r=".9" fill="currentColor" />
            </svg>
          </a-button>

          <template #overlay>
            <a-menu
              class="theme-menu"
              :selected-keys="selectedExtraThemeKeys"
              @click="onThemeMenuSelect"
            >
              <a-menu-item-group
                v-for="group in THEME_MENU_GROUPS"
                :key="group.key"
                :title="group.label"
              >
                <a-menu-item
                  v-for="key in group.themes"
                  :key="key"
                  :class="['theme-menu-item', { 'theme-menu-item-toggle': group.toggle }]"
                >
                  <!-- 色块直接取主题主色，新增主题自动生效 -->
                  <span
                    class="theme-swatch"
                    :style="{ backgroundColor: THEMES[key].palette.primary }"
                    aria-hidden="true"
                  ></span>
                  <span>{{ THEME_LABELS[key] }}</span>
                  <!-- 开关型主题显示当前启用状态，与设置页开关文案一致 -->
                  <span v-if="group.toggle" class="theme-toggle-state">
                    {{ eyeCareEnabled ? '开' : '关' }}
                  </span>
                </a-menu-item>
              </a-menu-item-group>
            </a-menu>
          </template>
        </a-dropdown>

      </a-layout-header>

      <a-layout-content ref="contentRef" class="app-content">
        <!-- 面包屑：放在滚动内容区内部，随页面内容正常滚动（不使用 fixed / sticky） -->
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

        <!-- 横向滚动容器：只有内容超宽时才出现横向滚动条 -->
        <div class="app-scroll" @wheel="onContentWheel">
          <RouterView />
          <SourceLinks />
        </div>
      </a-layout-content>
    </a-layout>

    <!-- 回到顶部：内容区滚动后显示，点击平滑滚回顶部 -->
    <div
      class="back-to-top"
      :class="{ 'is-visible': showBackToTop }"
      :aria-hidden="showBackToTop ? 'false' : 'true'"
    >
      <a-button
        type="primary"
        shape="circle"
        size="large"
        class="back-to-top-btn"
        aria-label="回到顶部"
        title="回到顶部"
        :tabindex="showBackToTop ? 0 : -1"
        @click="scrollToTop"
      >
        <svg
          class="back-to-top-icon"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M8 13V3M3.8 7.2 8 3l4.2 4.2"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            fill="none"
          />
        </svg>
      </a-button>
    </div>
  </a-layout>
  </a-config-provider>
</template>

<style lang="less" scoped>
.app-layout {
  /* 顶部栏与侧栏头部共用的高度基准，保证两者水平基准线完全一致 */
  --app-header-height: 64px;
  /* 整页高度锁定在视口内，滚动只发生在侧栏 / 内容区各自的容器里 */
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: @color-bg-muted;
}


/* 竖屏全屏、独立滚动的侧边栏 */
.app-sider {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  overflow-x: hidden;
  /* 滚动到边界时不把滚动传递给页面主体 */
  overscroll-behavior: contain;
  z-index: 100;
  border-right: 1px solid @color-border-light;
  scrollbar-gutter: stable;
}


/* 内容区为固定侧栏让出宽度（宽度由内联样式实时驱动） */
.app-main {
  min-width: 0;
  /* 与视口同高，内部再拆成「固定头部 + 可滚动内容」 */
  height: 100%;
  overflow: hidden;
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
  background: @color-text-secondary;
}


/* 窄屏展开时以浮层形式覆盖内容 */
@media (max-width: 991px) {
  .app-sider:not(.ant-layout-sider-collapsed) {
    box-shadow: 2px 0 12px rgba(0, 0, 0, 0.12);
  }
}


/* 面包屑：位于滚动内容区内部，随内容滚动（不使用 fixed / sticky） */
.app-breadcrumb-bar {
  padding: 12px 0 24px;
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
  color: #0958d9;
}


.crumb-link:hover {
  color: #003eb3;
}


.crumb-text {
  color: #595959;
}


/* 最后一级：当前页面，弱化且不可点击（#737373 在白底仍满足 4.5:1） */
.crumb-current {
  color: #737373;
  cursor: default;
}


@media (max-width: 575px) {
  .app-breadcrumb-bar {
    padding: 8px 0 16px;
  }

  .app-breadcrumb-bar :deep(.ant-breadcrumb) {
    font-size: 13px;
  }
}


.app-brand {
  position: sticky;
  top: 0;
  z-index: 1;
  /*
   * 与顶部栏同高（64px），并补一条同色底边：
   * 两者都是 border-box，内容区高度同为 63px，文字中心都落在 31.5px，
   * 因此在任何字体大小、任何屏宽下都处于同一水平基准线。
   */
  display: flex;
  align-items: center;
  height: var(--app-header-height);
  padding: 0 24px;
  font-size: 15px;
  font-weight: 600;
  /* 比主色 #1677ff 更深一档，15px 文字在白底对比度约 6.2:1 */
  color: #0958d9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: @color-white;
  border-bottom: 1px solid @color-border-light;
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


/*
 * 导航配色（默认 / 悬浮 / 激活 / 移动端共用同一套，antd 蓝色系）
 * - 默认文字 #1f1f1f：白底对比度约 16:1
 * - 悬浮文字 #0958d9 + 背景 #f0f5ff：对比度约 5.6:1
 * - 激活文字 #0958d9 + 背景 #e6f4ff：对比度约 5.5:1
 * 均满足 WCAG AA（正文 4.5:1）。
 */
.app-menu :deep(.ant-menu-item),
.app-menu :deep(.ant-menu-submenu-title) {
  color: #1f1f1f;
}


.app-menu :deep(.ant-menu-item:hover),
.app-menu :deep(.ant-menu-submenu-title:hover) {
  color: #0958d9;
  background-color: #f0f5ff;
}


.app-menu :deep(.ant-menu-item-selected) {
  color: #0958d9;
  background-color: #e6f4ff;
}


/* 选中项再次悬浮时加深一档，避免文字与背景对比度下降 */
.app-menu :deep(.ant-menu-item-selected:hover) {
  color: #003eb3;
  background-color: #d6e4ff;
}


/* 含选中子项的分组标题：仅文字高亮，不再叠加背景，保持层级清晰 */
.app-menu :deep(.ant-menu-submenu-selected > .ant-menu-submenu-title) {
  color: #0958d9;
}


/* 展开箭头属于非文字图形，保持 3:1 以上即可 */
.app-menu :deep(.ant-menu-submenu-arrow) {
  color: @color-text-secondary;
}


.app-header {
  /* 吸附在视口顶部：页面滚动时导航栏不消失 */
  position: sticky;
  top: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  /* 与侧栏头部共用同一高度变量，且用 flex 居中而非 line-height */
  height: var(--app-header-height);
  line-height: normal;
  gap: 8px;
  padding: 0 16px;
  background: @color-white;
  border-bottom: 1px solid @color-border-light;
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
}


/* 外部文档入口：位于头部右侧菜单组首位，用 auto 外边距把整组推到最右侧 */
.external-links-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: auto;
}


/* 主题切换按钮：与外部文档入口并排，图标同样用 flex 精确居中 */
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 4px;
}


/* 扩展主题菜单入口：与切换按钮并排，图标 flex 精确居中 */
.theme-menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 4px;
}


.theme-icon,
.header-icon {
  display: block;
  flex: 0 0 auto;
}


.app-content {
  /* 头部固定，内容区（含面包屑）占满剩余高度并整体滚动 */
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  /* 滚动到边界时不把滚动链给页面根容器（禁止滚动冒泡 / 滚动链） */
  overscroll-behavior: contain;
  padding: 0 24px 24px;
  scrollbar-width: thin;
  scrollbar-color: #bfbfbf @color-border-light;
}


/* 内容区竖向滚动条：与侧栏保持一致的细滚动条样式 */
.app-content::-webkit-scrollbar {
  width: 8px;
}


.app-content::-webkit-scrollbar-track {
  background: @color-border-light;
  border-radius: 4px;
}


.app-content::-webkit-scrollbar-thumb {
  background: #bfbfbf;
  border-radius: 4px;
}


.app-content::-webkit-scrollbar-thumb:hover {
  background: @color-text-secondary;
}


/* 横向滚动容器：只在子元素超宽时出现滚动条，内边距由外层 .app-content 保持 */
.app-scroll {
  overflow-x: auto;
  /* 横向滚动到边界时不传递滚动，避免带动页面 */
  overscroll-behavior-x: contain;
  /* Firefox 滚动条样式 */
  scrollbar-width: thin;
  scrollbar-color: #bfbfbf @color-border-light;
}


/* WebKit 滚动条样式，与 Ant Design 风格保持一致 */
.app-scroll {
&::-webkit-scrollbar {
  height: 8px;
}
&::-webkit-scrollbar-track {
  background: @color-border-light;
  border-radius: 4px;
}
&::-webkit-scrollbar-thumb {
  background: #bfbfbf;
  border-radius: 4px;
}
&::-webkit-scrollbar-thumb:hover {
  background: @color-text-secondary;
}
}


/* 回到顶部：固定在页面右侧靠上，仅在内容区发生滚动后显示 */
.back-to-top {
  position: fixed;
  top: 88px;
  right: 24px;
  z-index: 890;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: scale(0.9);
  transform-origin: right top;
  transition:
    opacity 0.2s ease,
    transform 0.2s ease,
    visibility 0s linear 0.2s;
}

.back-to-top.is-visible {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
  transform: scale(1);
  transition:
    opacity 0.2s ease,
    transform 0.2s ease,
    visibility 0s;
}

.back-to-top-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  line-height: 1;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.16);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.back-to-top-btn:hover {
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
  transform: translateY(-2px);
}

.back-to-top-icon {
  display: block;
  flex: 0 0 auto;
}


@media (max-width: 575px) {
  .app-content {
    padding: 0 16px 16px;
  }

  .back-to-top {
    top: 76px;
    right: 12px;
  }
}
</style>

<style lang="less">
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
  background: @color-text-secondary;
}

/* ---------------- 扩展主题菜单（浮层挂在 body 上，需非 scoped 样式） ----------------
 * 菜单结构由 THEME_MENU_GROUPS 驱动，这里只负责「色块 + 文字」的排版，
 * 各项颜色交给 antd token（含夜间算法、暖阳 token），无需逐主题覆盖。
 */
.theme-menu-overlay .ant-dropdown-menu {
  min-width: 168px;
}

.theme-menu-overlay .theme-menu-item .ant-dropdown-menu-title-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 开关型主题（护眼）的「开 / 关」状态：跟随文字颜色，弱化显示 */
.theme-menu-overlay .theme-toggle-state {
  margin-left: auto;
  padding-left: 8px;
  font-size: 12px;
  color: inherit;
  opacity: 0.65;
}

/* ---------------- 头部外部文档菜单（浮层挂在 body 上，需非 scoped 样式） ---------------- */
.external-links-overlay .ant-dropdown-menu {
  min-width: 200px;
}

.external-links-overlay .ant-dropdown-menu-item.external-link-item {
  padding: 0;
}

.external-links-overlay .external-link-item .ant-dropdown-menu-title-content {
  flex: 1;
  min-width: 0;
}

.external-links-overlay .external-link {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 5px 12px;
  color: inherit;
}

.external-links-overlay .external-link:hover {
  color: inherit;
}

.external-links-overlay .external-link-text {
  flex: 1;
  min-width: 0;
}

.external-links-overlay .external-link-icon {
  display: block;
  flex: 0 0 auto;
  opacity: 0.65;
}

.external-links-overlay .external-link:hover .external-link-icon {
  opacity: 1;
}

.theme-swatch {
  display: inline-block;
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 50%;
}

body.theme-dark .theme-swatch {
  border-color: rgba(255, 255, 255, 0.25);
}

body.theme-warm .theme-swatch {
  border-color: rgba(61, 43, 31, 0.2);
}

body.theme-eye-green .theme-swatch {
  border-color: rgba(47, 61, 51, 0.2);
}

/* ---------------- 夜间模式：自定义样式部分 ----------------
 * antd 组件由 ConfigProvider 的 darkAlgorithm 接管，这里只覆盖手写的固定色值。
 * 配色与 antd 暗色主题保持一致：#141414 容器底、#1f1f1f 面板、#303030 边框。
 */
body.theme-dark {
  color-scheme: dark;
  background: #141414;
}

body.theme-dark .app-sider,
body.theme-dark .app-brand,
body.theme-dark .app-header {
  background: #1f1f1f;
}

body.theme-dark .app-sider {
  border-right-color: #303030;
}

body.theme-dark .app-header {
  border-bottom-color: #303030;
}

body.theme-dark .app-brand {
  color: #4096ff;
  border-bottom-color: #303030;
}

body.theme-dark .app-layout,
body.theme-dark .app-content {
  background: #141414;
}

/* 菜单：默认 / 悬浮 / 激活 */
body.theme-dark .app-menu {
  background: transparent;
}

body.theme-dark .app-menu .ant-menu-item,
body.theme-dark .app-menu .ant-menu-submenu-title {
  color: rgba(255, 255, 255, 0.85);
}

body.theme-dark .app-menu .ant-menu-item:hover,
body.theme-dark .app-menu .ant-menu-submenu-title:hover {
  color: #4096ff;
  background-color: #262626;
}

body.theme-dark .app-menu .ant-menu-item-selected {
  color: #4096ff;
  background-color: #111a2c;
}

body.theme-dark .app-menu .ant-menu-item-selected:hover {
  color: #69b1ff;
  background-color: #17233a;
}

body.theme-dark .app-menu .ant-menu-submenu-selected > .ant-menu-submenu-title {
  color: #4096ff;
}

body.theme-dark .app-menu .ant-menu-submenu-arrow {
  color: @color-text-secondary;
}

/* 面包屑 */
body.theme-dark .crumb-link {
  color: #4096ff;
}

body.theme-dark .crumb-link:hover {
  color: #69b1ff;
}

body.theme-dark .crumb-text {
  color: #a6a6a6;
}

body.theme-dark .crumb-current {
  color: @color-text-secondary;
}

body.theme-dark .app-breadcrumb-bar .ant-breadcrumb-separator {
  color: #595959;
}

/* 代码块与浅灰输出区 */
body.theme-dark pre,
body.theme-dark code,
body.theme-dark .code {
  background: #1f1f1f !important;
  color: #e6e6e6;
  border-color: #303030 !important;
}

/* 滚动条 */
body.theme-dark .app-sider,
body.theme-dark .app-content,
body.theme-dark .app-scroll {
  scrollbar-color: #595959 #141414;
}

body.theme-dark .app-sider::-webkit-scrollbar-track,
body.theme-dark .app-content::-webkit-scrollbar-track,
body.theme-dark .app-scroll::-webkit-scrollbar-track {
  background: #141414;
}

body.theme-dark .app-sider::-webkit-scrollbar-thumb,
body.theme-dark .app-content::-webkit-scrollbar-thumb,
body.theme-dark .app-scroll::-webkit-scrollbar-thumb {
  background: #595959;
}

body.theme-dark .app-sider::-webkit-scrollbar-thumb:hover,
body.theme-dark .app-content::-webkit-scrollbar-thumb:hover,
body.theme-dark .app-scroll::-webkit-scrollbar-thumb:hover {
  background: @color-text-secondary;
}

/* ---------------- 暖阳主题：自定义样式部分 ----------------
 * antd 组件由 ConfigProvider 的 token 接管（琥珀橙主色 + 奶油底色），
 * 这里只覆盖手写的固定色值。色板见 src/theme/themes.js 的 warm.palette。
 */
body.theme-warm {
  color-scheme: light;
  background: #fff8f0;
}

body.theme-warm .app-sider,
body.theme-warm .app-brand,
body.theme-warm .app-header {
  background: #fffdf9;
}

body.theme-warm .app-sider {
  border-right-color: #f0d9c2;
}

body.theme-warm .app-header {
  border-bottom-color: #f0d9c2;
}

body.theme-warm .app-brand {
  color: #c2410c;
  border-bottom-color: #f0d9c2;
}

body.theme-warm .app-layout,
body.theme-warm .app-content {
  background: #fff8f0;
}

/* 菜单：默认 / 悬浮 / 激活 */
body.theme-warm .app-menu {
  background: transparent;
}

body.theme-warm .app-menu .ant-menu-item,
body.theme-warm .app-menu .ant-menu-submenu-title {
  color: #3d2b1f;
}

body.theme-warm .app-menu .ant-menu-item:hover,
body.theme-warm .app-menu .ant-menu-submenu-title:hover {
  color: #9a3412;
  background-color: #fff1e6;
}

body.theme-warm .app-menu .ant-menu-item-selected {
  color: #9a3412;
  background-color: #ffedd5;
}

body.theme-warm .app-menu .ant-menu-item-selected:hover {
  color: #7c2d12;
  background-color: #fed7aa;
}

body.theme-warm .app-menu .ant-menu-submenu-selected > .ant-menu-submenu-title {
  color: #9a3412;
}

body.theme-warm .app-menu .ant-menu-submenu-arrow {
  color: #8c7a6b;
}

/* 面包屑 */
body.theme-warm .crumb-link {
  color: #c2410c;
}

body.theme-warm .crumb-link:hover {
  color: #9a3412;
}

body.theme-warm .crumb-text {
  color: #6b5544;
}

body.theme-warm .crumb-current {
  color: #8c7a6b;
}

body.theme-warm .app-breadcrumb-bar .ant-breadcrumb-separator {
  color: #d9c3ab;
}

/* 代码块与浅灰输出区 */
body.theme-warm pre,
body.theme-warm code,
body.theme-warm .code {
  background: #fdf1e3 !important;
  color: #3d2b1f;
  border-color: #f0d9c2 !important;
}

/* 滚动条 */
body.theme-warm .app-sider,
body.theme-warm .app-content,
body.theme-warm .app-scroll {
  scrollbar-color: #d9c3ab #fff8f0;
}

body.theme-warm .app-sider::-webkit-scrollbar-track,
body.theme-warm .app-content::-webkit-scrollbar-track,
body.theme-warm .app-scroll::-webkit-scrollbar-track {
  background: #fff8f0;
}

body.theme-warm .app-sider::-webkit-scrollbar-thumb,
body.theme-warm .app-content::-webkit-scrollbar-thumb,
body.theme-warm .app-scroll::-webkit-scrollbar-thumb {
  background: #d9c3ab;
}

body.theme-warm .app-sider::-webkit-scrollbar-thumb:hover,
body.theme-warm .app-content::-webkit-scrollbar-thumb:hover,
body.theme-warm .app-scroll::-webkit-scrollbar-thumb:hover {
  background: #c2a887;
}

/* ---------------- 护眼模式：自定义样式部分 ----------------
 * antd 组件由 ConfigProvider 的 token 接管（暖黄纸张底 + 琥珀棕主色），
 * 这里只覆盖手写的固定色值。色板见 src/theme/themes.js 的 eyeCare.palette。
 */
body.theme-eye-care {
  color-scheme: light;
  background: var(--theme-bg-layout, #f5f0dc);
}

body.theme-eye-care .app-sider,
body.theme-eye-care .app-brand,
body.theme-eye-care .app-header {
  background: #fbf8ea;
}

body.theme-eye-care .app-sider {
  border-right-color: #e3d9bd;
}

body.theme-eye-care .app-header {
  border-bottom-color: #e3d9bd;
}

body.theme-eye-care .app-brand {
  color: #8a6a3b;
  border-bottom-color: #e3d9bd;
}

body.theme-eye-care .app-layout,
body.theme-eye-care .app-content {
  background: var(--theme-bg-layout, #f5f0dc);
}

/* 菜单：默认 / 悬浮 / 激活 */
body.theme-eye-care .app-menu {
  background: transparent;
}

body.theme-eye-care .app-menu .ant-menu-item,
body.theme-eye-care .app-menu .ant-menu-submenu-title {
  color: #453f30;
}

body.theme-eye-care .app-menu .ant-menu-item:hover,
body.theme-eye-care .app-menu .ant-menu-submenu-title:hover {
  color: #74562d;
  background-color: #f0e8cd;
}

body.theme-eye-care .app-menu .ant-menu-item-selected {
  color: #74562d;
  background-color: #eadfbf;
}

body.theme-eye-care .app-menu .ant-menu-item-selected:hover {
  color: #5f4624;
  background-color: #e2d5b0;
}

body.theme-eye-care .app-menu .ant-menu-submenu-selected > .ant-menu-submenu-title {
  color: #74562d;
}

body.theme-eye-care .app-menu .ant-menu-submenu-arrow {
  color: #756e5b;
}

/* 面包屑 */
body.theme-eye-care .crumb-link {
  color: #8a6a3b;
}

body.theme-eye-care .crumb-link:hover {
  color: #74562d;
}

body.theme-eye-care .crumb-text {
  color: #635c49;
}

body.theme-eye-care .crumb-current {
  color: #756e5b;
}

body.theme-eye-care .app-breadcrumb-bar .ant-breadcrumb-separator {
  color: #cdbf9e;
}

/* 代码块与浅灰输出区 */
body.theme-eye-care pre,
body.theme-eye-care code,
body.theme-eye-care .code {
  background: #efe7cc !important;
  color: #453f30;
  border-color: #e3d9bd !important;
}

/* 滚动条 */
body.theme-eye-care .app-sider,
body.theme-eye-care .app-content,
body.theme-eye-care .app-scroll {
  scrollbar-color: #cfc3a4 #f5f0dc;
}

body.theme-eye-care .app-sider::-webkit-scrollbar-track,
body.theme-eye-care .app-content::-webkit-scrollbar-track,
body.theme-eye-care .app-scroll::-webkit-scrollbar-track {
  background: #f5f0dc;
}

body.theme-eye-care .app-sider::-webkit-scrollbar-thumb,
body.theme-eye-care .app-content::-webkit-scrollbar-thumb,
body.theme-eye-care .app-scroll::-webkit-scrollbar-thumb {
  background: #cfc3a4;
}

body.theme-eye-care .app-sider::-webkit-scrollbar-thumb:hover,
body.theme-eye-care .app-content::-webkit-scrollbar-thumb:hover,
body.theme-eye-care .app-scroll::-webkit-scrollbar-thumb:hover {
  background: #b5a884;
}

/* ---------------- 护眼绿主题：自定义样式部分 ----------------
 * antd 组件由 ConfigProvider 的 token 接管（柔和鼠尾草绿底 + 墨绿主色），
 * 这里只覆盖手写的固定色值。色板见 src/theme/themes.js 的 eyeGreen.palette。
 */
body.theme-eye-green {
  color-scheme: light;
  background: var(--theme-bg-layout, #eef4ec);
}

body.theme-eye-green .app-sider,
body.theme-eye-green .app-brand,
body.theme-eye-green .app-header {
  background: #f7faf5;
}

body.theme-eye-green .app-sider {
  border-right-color: #d4e2d0;
}

body.theme-eye-green .app-header {
  border-bottom-color: #d4e2d0;
}

body.theme-eye-green .app-brand {
  color: #4a7c59;
  border-bottom-color: #d4e2d0;
}

body.theme-eye-green .app-layout,
body.theme-eye-green .app-content {
  background: var(--theme-bg-layout, #eef4ec);
}

/* 菜单：默认 / 悬浮 / 激活 */
body.theme-eye-green .app-menu {
  background: transparent;
}

body.theme-eye-green .app-menu .ant-menu-item,
body.theme-eye-green .app-menu .ant-menu-submenu-title {
  color: #2f3d33;
}

body.theme-eye-green .app-menu .ant-menu-item:hover,
body.theme-eye-green .app-menu .ant-menu-submenu-title:hover {
  color: #3b6649;
  background-color: #e4efdf;
}

body.theme-eye-green .app-menu .ant-menu-item-selected {
  color: #3b6649;
  background-color: #d7e8d0;
}

body.theme-eye-green .app-menu .ant-menu-item-selected:hover {
  color: #2e5239;
  background-color: #c6dcc0;
}

body.theme-eye-green .app-menu .ant-menu-submenu-selected > .ant-menu-submenu-title {
  color: #3b6649;
}

body.theme-eye-green .app-menu .ant-menu-submenu-arrow {
  color: #6b7d6e;
}

/* 面包屑 */
body.theme-eye-green .crumb-link {
  color: #4a7c59;
}

body.theme-eye-green .crumb-link:hover {
  color: #3b6649;
}

body.theme-eye-green .crumb-text {
  color: #536557;
}

body.theme-eye-green .crumb-current {
  color: #6b7d6e;
}

body.theme-eye-green .app-breadcrumb-bar .ant-breadcrumb-separator {
  color: #b8cbb6;
}

/* 代码块与浅灰输出区 */
body.theme-eye-green pre,
body.theme-eye-green code,
body.theme-eye-green .code {
  background: #e9f2e4 !important;
  color: #2f3d33;
  border-color: #d4e2d0 !important;
}

/* 滚动条 */
body.theme-eye-green .app-sider,
body.theme-eye-green .app-content,
body.theme-eye-green .app-scroll {
  scrollbar-color: #b8cbb6 #eef4ec;
}

body.theme-eye-green .app-sider::-webkit-scrollbar-track,
body.theme-eye-green .app-content::-webkit-scrollbar-track,
body.theme-eye-green .app-scroll::-webkit-scrollbar-track {
  background: #eef4ec;
}

body.theme-eye-green .app-sider::-webkit-scrollbar-thumb,
body.theme-eye-green .app-content::-webkit-scrollbar-thumb,
body.theme-eye-green .app-scroll::-webkit-scrollbar-thumb {
  background: #b8cbb6;
}

body.theme-eye-green .app-sider::-webkit-scrollbar-thumb:hover,
body.theme-eye-green .app-content::-webkit-scrollbar-thumb:hover,
body.theme-eye-green .app-scroll::-webkit-scrollbar-thumb:hover {
  background: #9eb89b;
}

/* ---------------- 护眼主题：内容区域写死的浅色背景统一跟随主题 ----------------
 * demo 页面 / 子组件中把面板、代码预览区等写死为 @color-bg-subtle / @color-bg-muted 等中性浅色，
 * 这些颜色在护眼主题下不会变化。这里统一覆盖为 palette 定义值（body 上的 CSS 变量），
 * 保证护眼模式与护眼绿切换时，主内容容器、卡片、列表等元素背景即时同步刷新。
 */
body.theme-eye-care .app-content :is(.dom, .tag-preview, .code-preview, .panel-row),
body.theme-eye-green .app-content :is(.dom, .tag-preview, .code-preview, .panel-row) {
  background: var(--theme-bg-container);
  color: var(--theme-text);
  border-color: var(--theme-border);
}

</style>
