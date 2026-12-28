import { inject } from 'vue'

// provide/inject 使用 Symbol，避免与其他插件的字符串 key 冲突
export const formatterKey = Symbol('formatter')

/** 纯格式化服务：与组件、DOM 解耦，也可以在普通 JS 模块中使用。 */
export function createFormatter({ locale = 'zh-CN', currency = 'CNY' } = {}) {
  const currencyFormatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  })
  const numberFormatter = new Intl.NumberFormat(locale)
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return Object.freeze({
    currency: (value) => currencyFormatter.format(value),
    number: (value) => numberFormatter.format(value),
    date: (value) => dateFormatter.format(new Date(value)),
    truncate: (value, length = 12) =>
      value.length > length ? `${value.slice(0, length)}…` : value,
  })
}

/** Composition API 推荐通过 inject 使用，便于测试和追踪依赖。 */
export function useFormatter() {
  const formatter = inject(formatterKey)
  if (!formatter) throw new Error('请先通过 app.use(formatterPlugin) 注册格式化插件')
  return formatter
}

export const formatterPlugin = {
  install(app, options = {}) {
    const formatter = createFormatter(options)

    // 同时提供两种使用方式：setup 中 useFormatter()，模板中 $format
    app.provide(formatterKey, formatter)
    app.config.globalProperties.$format = formatter
  },
}

export default formatterPlugin
