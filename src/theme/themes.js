/**
 * 主题色值配置文件
 *
 * 每个主题包含三部分：
 * - algorithm: antd 主题算法（default / dark）
 * - token:     传给 ConfigProvider 的 antd token 覆盖（可选）
 * - palette:   项目自定义样式使用的完整色板（背景 / 文字 / 边框 / 交互状态等）
 */
export const THEME_LABELS = {
  light: '日间',
  dark: '夜间',
  warm: '暖阳',
}

export const THEMES = {
  light: {
    label: THEME_LABELS.light,
    algorithm: 'default',
    /** 日间主题沿用 antd 默认色板，不注入任何 token，保持原有视觉不变 */
    token: undefined,
    cssClass: '',
    palette: {
      primary: '#1677ff',
      primaryHover: '#0958d9',
      primaryActive: '#003eb3',
      primaryDisabled: '#bfbfbf',
      bgLayout: '#f5f5f5',
      bgContainer: '#ffffff',
      bgHover: '#f0f5ff',
      bgSelected: '#e6f4ff',
      bgSelectedHover: '#d6e4ff',
      text: '#1f1f1f',
      textSecondary: '#595959',
      textMuted: '#737373',
      textDisabled: '#bfbfbf',
      border: '#f0f0f0',
      borderSecondary: '#f0f0f0',
      scrollThumb: '#bfbfbf',
      scrollTrack: '#f0f0f0',
      tooltipBg: '#ffffff',
      tooltipText: '#000000',
    },
  },

  dark: {
    label: THEME_LABELS.dark,
    algorithm: 'dark',
    /** 夜间主题完全交给 antd darkAlgorithm，保持原有视觉不变 */
    token: undefined,
    cssClass: 'theme-dark',
    palette: {
      primary: '#4096ff',
      primaryHover: '#69b1ff',
      primaryActive: '#91caff',
      primaryDisabled: '#595959',
      bgLayout: '#141414',
      bgContainer: '#1f1f1f',
      bgHover: '#262626',
      bgSelected: '#111a2c',
      bgSelectedHover: '#17233a',
      text: 'rgba(255, 255, 255, 0.85)',
      textSecondary: '#a6a6a6',
      textMuted: '#8c8c8c',
      textDisabled: '#595959',
      border: '#303030',
      borderSecondary: '#303030',
      scrollThumb: '#595959',
      scrollTrack: '#141414',
      tooltipBg: '#1f1f1f',
      tooltipText: '#f0f0f0',
    },
  },

  warm: {
    label: THEME_LABELS.warm,
    algorithm: 'default',
    /** 暖阳：琥珀橙主色 + 奶油底色，antd 组件通过 token 统一着色 */
    token: {
      colorPrimary: '#c2410c',
      colorInfo: '#c2410c',
      colorLink: '#c2410c',
      colorLinkHover: '#9a3412',
      colorLinkActive: '#7c2d12',
      colorBgLayout: '#fff8f0',
      colorBgContainer: '#fffdf9',
      colorBgElevated: '#ffffff',
      colorBorder: '#f0d9c2',
      colorBorderSecondary: '#f5e6d3',
      colorText: '#3d2b1f',
      colorTextSecondary: '#6b5544',
    },
    cssClass: 'theme-warm',
    palette: {
      primary: '#c2410c',
      primaryHover: '#9a3412',
      primaryActive: '#7c2d12',
      primaryDisabled: '#e7c7b4',
      bgLayout: '#fff8f0',
      bgContainer: '#fffdf9',
      bgHover: '#fff1e6',
      bgSelected: '#ffedd5',
      bgSelectedHover: '#fed7aa',
      text: '#3d2b1f',
      textSecondary: '#6b5544',
      textMuted: '#8c7a6b',
      textDisabled: '#b8a696',
      border: '#f0d9c2',
      borderSecondary: '#f5e6d3',
      scrollThumb: '#d9c3ab',
      scrollTrack: '#fff8f0',
      tooltipBg: '#3d2b1f',
      tooltipText: '#fff7ed',
    },
  },
}

/** 全部主题 key，用于校验本地存储中的主题偏好 */
export const THEME_KEYS = Object.keys(THEMES)

/**
 * 顶部「扩展主题」菜单的分组结构。
 *
 * 日间 / 夜间属于基础主题，由顶部的一键切换按钮负责，不放在该菜单里。
 * 暖阳等独立主题统一走这里配置：
 * 新增主题时只需 1) 在 THEMES 中补充色值配置，2) 把 key 追加到对应分组的 themes，
 * 菜单会自动渲染（含分组标题、色块、选中态），无需改动 App.vue 的菜单模板。
 */
export const THEME_MENU_GROUPS = [
  {
    key: 'warm',
    label: '暖阳色系',
    themes: ['warm'],
  },
]
