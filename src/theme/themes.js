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
  eyeCare: '护眼模式',
  eyeGreen: '护眼绿',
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

  eyeCare: {
    label: THEME_LABELS.eyeCare,
    algorithm: 'default',
    /**
     * 护眼模式：暖黄纸张底色 + 琥珀棕主色，规避高蓝光色相；
     * 文字不使用纯黑，正文对比度约 9:1、次要文字约 6:1，久看不刺眼且仍满足 WCAG AA。
     */
    token: {
      colorPrimary: '#8a6a3b',
      colorInfo: '#8a6a3b',
      colorLink: '#8a6a3b',
      colorLinkHover: '#74562d',
      colorLinkActive: '#5f4624',
      colorBgLayout: '#f5f0dc',
      colorBgContainer: '#fbf8ea',
      colorBgElevated: '#fffdf4',
      colorBorder: '#e3d9bd',
      colorBorderSecondary: '#ece3cb',
      colorText: '#453f30',
      colorTextSecondary: '#635c49',
    },
    cssClass: 'theme-eye-care',
    palette: {
      primary: '#8a6a3b',
      primaryHover: '#74562d',
      primaryActive: '#5f4624',
      primaryDisabled: '#cbbfa5',
      bgLayout: '#f5f0dc',
      bgContainer: '#fbf8ea',
      bgHover: '#f0e8cd',
      bgSelected: '#eadfbf',
      bgSelectedHover: '#e2d5b0',
      text: '#453f30',
      textSecondary: '#635c49',
      textMuted: '#756e5b',
      textDisabled: '#a9a08a',
      border: '#e3d9bd',
      borderSecondary: '#ece3cb',
      scrollThumb: '#cfc3a4',
      scrollTrack: '#f5f0dc',
      tooltipBg: '#453f30',
      tooltipText: '#faf6e8',
    },
  },

  eyeGreen: {
    label: THEME_LABELS.eyeGreen,
    algorithm: 'default',
    /**
     * 护眼绿：柔和鼠尾草绿底色 + 低饱和墨绿主色，规避高蓝光色相；
     * 正文为深绿灰而非纯黑，对比度约 10:1、次要文字约 5:1，久看不刺眼且满足 WCAG AA。
     */
    token: {
      colorPrimary: '#4a7c59',
      colorInfo: '#4a7c59',
      colorLink: '#4a7c59',
      colorLinkHover: '#3b6649',
      colorLinkActive: '#2e5239',
      colorBgLayout: '#eef4ec',
      colorBgContainer: '#f7faf5',
      colorBgElevated: '#ffffff',
      colorBorder: '#d4e2d0',
      colorBorderSecondary: '#e0ebe0',
      colorText: '#2f3d33',
      colorTextSecondary: '#536557',
    },
    cssClass: 'theme-eye-green',
    palette: {
      primary: '#4a7c59',
      primaryHover: '#3b6649',
      primaryActive: '#2e5239',
      primaryDisabled: '#a8c0ae',
      bgLayout: '#eef4ec',
      bgContainer: '#f7faf5',
      bgHover: '#e4efdf',
      bgSelected: '#d7e8d0',
      bgSelectedHover: '#c6dcc0',
      text: '#2f3d33',
      textSecondary: '#536557',
      textMuted: '#6b7d6e',
      textDisabled: '#a3b1a5',
      border: '#d4e2d0',
      borderSecondary: '#e0ebe0',
      scrollThumb: '#b8cbb6',
      scrollTrack: '#eef4ec',
      tooltipBg: '#2f3d33',
      tooltipText: '#f2f7f0',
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
 *
 * 分组可标记 toggle: true 表示「开关型」主题（如护眼）：点击在启用 / 关闭之间切换，
 * 关闭时恢复启用前的主题，与系统设置里的护眼开关共用同一套逻辑。
 */
export const THEME_MENU_GROUPS = [
  {
    key: 'warm',
    label: '暖阳色系',
    themes: ['warm'],
  },
  {
    key: 'eyeGreen',
    label: '护眼绿色系',
    themes: ['eyeGreen'],
  },
  {
    key: 'eyeCare',
    label: '护眼主题',
    themes: ['eyeCare'],
    toggle: true,
  },
]

/** 开关型主题 key 集合：这些项点击时切换启用状态，而非直接选中 */
export const TOGGLE_THEME_KEYS = new Set(
  THEME_MENU_GROUPS.filter((group) => group.toggle).flatMap((group) => group.themes),
)
