<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import MenuItems from '../nav/MenuItems.vue'

const props = defineProps({
  // 由 App 统一构建的路由菜单树
  menuTree: { type: Array, required: true },
  // 是否收起（由顶部触发按钮控制，App 同步给内容区让出宽度）
  collapsed: { type: Boolean, required: true },
  // 侧栏宽度（由 App 持有，拖拽 / 键盘调整后通过事件回写）
  siderWidth: { type: Number, required: true },
  // 窄屏状态：窄屏下侧栏为覆盖式，不显示拖拽手柄
  isMobile: { type: Boolean, required: true },
})

const emit = defineEmits(['update-collapsed', 'update-width'])

const route = useRoute()

// ---------------- 菜单展开状态（含本地记忆） ----------------
const OPEN_KEYS_STORAGE_KEY = 'vue-app:menu-open-keys'
// 分组菜单默认是否展开：true = 默认展开
const DEFAULT_EXPANDED = true

const activePath = computed(() => route.path)

function collectGroupPaths(nodes, acc = []) {
  for (const node of nodes) {
    if (node.children.length > 0) {
      acc.push(node.path)
      collectGroupPaths(node.children, acc)
    }
  }
  return acc
}

function flattenNodes(nodes, acc = []) {
  for (const node of nodes) {
    acc.push(node)
    flattenNodes(node.children, acc)
  }
  return acc
}

const groupPaths = collectGroupPaths(props.menuTree)
const groupPathSet = new Set(groupPaths)

// 自身带页面的分组：选中时要落到「总览」子项上
const ownRouteGroupPaths = new Set(
  flattenNodes(props.menuTree)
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

// 路由变化时：自动展开所在分组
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
  },
)

// ---------------- 侧栏宽度拖拽 ----------------
const SIDER_MIN_WIDTH = 200
const SIDER_MAX_WIDTH = 500

let resizing = false
let resizeStartX = 0
let resizeStartWidth = 0

function clampWidth(width) {
  return Math.min(SIDER_MAX_WIDTH, Math.max(SIDER_MIN_WIDTH, width))
}

function onResizeMove(event) {
  if (!resizing) return
  emit('update-width', clampWidth(resizeStartWidth + (event.clientX - resizeStartX)))
}

function stopResize() {
  if (!resizing) return
  resizing = false
  document.body.classList.remove('is-resizing-sider')
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
}

function startResize(event) {
  if (props.isMobile || props.collapsed) return
  resizing = true
  resizeStartX = event.clientX
  resizeStartWidth = props.siderWidth
  document.body.classList.add('is-resizing-sider')
  // 监听挂到 window，拖到侧栏外也不会中断
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', stopResize)
  window.addEventListener('pointercancel', stopResize)
}

/** 键盘调整（←/→），便于无障碍使用 */
function nudgeWidth(delta) {
  emit('update-width', clampWidth(props.siderWidth + delta))
}

onUnmounted(() => {
  // 组件卸载时兜底清理拖拽监听
  resizing = false
  document.body.classList.remove('is-resizing-sider')
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
})
</script>

<template>
  <a-layout-sider
    :collapsed="collapsed"
    :trigger="null"
    collapsible
    :width="siderWidth"
    :collapsed-width="0"
    theme="light"
    class="app-sider"
    @update:collapsed="emit('update-collapsed', $event)"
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
</template>

<style lang="less" scoped>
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
</style>

<style lang="less">
/* 作用于 body 的拖拽状态样式：scoped 样式无法直接命中 body，因此放在非 scoped 块 */
body.is-resizing-sider {
  cursor: col-resize;
  /* 拖拽期间禁止选中文本，避免拖出蓝色选区 */
  user-select: none;
}

/* 拖拽过程中指示线同样保持灰色（与 hover 一致） */
body.is-resizing-sider .sider-resizer::after {
  background: @color-text-secondary;
}
</style>
