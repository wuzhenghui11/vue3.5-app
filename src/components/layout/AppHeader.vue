<script setup>
import { ref } from 'vue'
import { THEME_LABELS, THEME_MENU_GROUPS, THEMES } from '../../theme/themes'

defineProps({
  // 侧栏是否收起：决定菜单按钮的 aria-expanded
  collapsed: { type: Boolean, required: true },
  // 当前主题标识（日间 / 夜间 / 护眼 / 暖阳等）
  themeMode: { type: String, required: true },
  // 是否夜间主题
  isDark: { type: Boolean, required: true },
  // 基础主题切换按钮的提示文案（下一次切换到的主题）
  baseToggleLabel: { type: String, required: true },
  // 扩展主题菜单当前高亮项
  selectedExtraThemeKeys: { type: Array, required: true },
  // 护眼模式是否启用（开关型主题菜单显示 开 / 关）
  eyeCareEnabled: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle-sider', 'toggle-theme', 'select-theme'])

const themeMenuLabel = '更多主题色'

function onThemeMenuSelect({ key }) {
  emit('select-theme', key)
}

// 头部「外部文档」菜单：点击菜单项（在新标签页打开链接）后收起菜单
const externalMenuOpen = ref(false)

function onExternalMenuClick() {
  externalMenuOpen.value = false
}
</script>

<template>
  <a-layout-header class="app-header">
    <a-button
      type="text"
      class="app-trigger"
      aria-label="打开 / 关闭菜单"
      :aria-expanded="String(!collapsed)"
      @click="emit('toggle-sider')"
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
      @click="emit('toggle-theme')"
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
</template>

<style lang="less" scoped>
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
</style>

<style lang="less">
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
</style>
