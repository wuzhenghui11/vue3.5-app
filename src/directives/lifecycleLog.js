/**
 * 自定义指令 v-lifecycle：完整覆盖 Vue 3 自定义指令的 7 个生命周期钩子。
 *
 * 调用顺序：
 *   首次挂载：created → beforeMount → mounted
 *   响应更新：beforeUpdate → updated
 *   卸载销毁：beforeUnmount → unmounted
 *
 * 每个钩子都会：
 * 1. 通过 console.log 输出钩子名、触发时机、绑定参数（arg / modifiers / value / oldValue）与时间戳；
 * 2. 如果绑定值里提供 onLog 回调，则把同样的信息回传给演示页面做可视化展示。
 */

/** 指令钩子的固定顺序，供页面展示计数与顺序使用 */
export const LIFECYCLE_HOOKS = Object.freeze([
  'created',
  'beforeMount',
  'mounted',
  'beforeUpdate',
  'updated',
  'beforeUnmount',
  'unmounted',
])

/** 每个钩子的触发时机、典型使用场景与常用操作，同时用于控制台日志与页面说明表格 */
export const HOOK_META = Object.freeze({
  created: {
    timing: '元素属性或事件监听器应用之前',
    scene: '只需要读取指令绑定信息时初始化内部状态',
    usage: '读取 arg / modifiers / value，写入 WeakMap 缓存；不要访问父节点或 DOM 尺寸',
  },
  beforeMount: {
    timing: '元素即将插入父节点，尚未挂载到页面',
    scene: '挂载前最后一次调整元素状态',
    usage: '设置初始样式或属性，注意此时元素还不在文档中',
  },
  mounted: {
    timing: '元素已插入页面，父子组件均已挂载',
    scene: '需要访问真实 DOM、测量尺寸或绑定原生事件',
    usage: 'focus()、getBoundingClientRect()、addEventListener、初始化第三方 DOM 库',
  },
  beforeUpdate: {
    timing: '所在组件更新前，元素上的绑定值已是最新，DOM 还是旧内容',
    scene: '需要在 DOM 更新前记录旧状态或做对比',
    usage: '保存更新前的位置 / 尺寸 / 滚动值，比较 binding.value 与 binding.oldValue',
  },
  updated: {
    timing: '所在组件及其子组件更新完成，元素 DOM 已同步',
    scene: '内容变化后需要重新测量或同步第三方库',
    usage: '重新计算布局、更新图表或虚拟列表，避免在此修改响应式状态导致无限更新',
  },
  beforeUnmount: {
    timing: '元素即将从页面移除，此时仍可访问 DOM',
    scene: '卸载前的收尾工作',
    usage: '保存状态、读取最终尺寸，准备释放资源',
  },
  unmounted: {
    timing: '元素已从页面移除，组件实例与指令绑定即将销毁',
    scene: '必须清理副作用，防止内存泄漏',
    usage: 'removeEventListener、clearTimeout / clearInterval、disconnect 观察器、destroy 第三方实例',
  },
})

/** 毫秒补零，用于生成 HH:mm:ss.SSS 格式时间戳 */
function pad(value, length = 2) {
  return String(value).padStart(length, '0')
}

/** 生成带毫秒的本地时间字符串，供日志和页面展示 */
export function formatClockTime(at) {
  const date = new Date(at)
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`
}

/** 安全序列化任意值，避免循环引用导致日志抛错 */
function stringify(value) {
  if (value === undefined) return 'undefined'
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

/** 去掉绑定值中的函数（例如 onLog 回调），让日志只保留可读的业务数据 */
function toLoggable(value) {
  if (!value || typeof value !== 'object') return value
  const result = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'function') continue
    result[key] = item
  }
  return result
}

/** 提取指令绑定参数并生成一行摘要 */
function describeBinding(binding) {
  const detail = {
    arg: binding.arg ?? null,
    modifiers: Object.keys(binding.modifiers ?? {}),
    value: toLoggable(binding.value),
    oldValue: toLoggable(binding.oldValue),
  }

  const parts = [
    `arg=${detail.arg ?? '无'}`,
    `modifiers=${detail.modifiers.join('.') || '无'}`,
    `value=${stringify(detail.value)}`,
  ]
  // 首次挂载时 oldValue 为 undefined，只有更新阶段才会出现对比值
  if (detail.oldValue !== undefined) parts.push(`oldValue=${stringify(detail.oldValue)}`)

  return { detail, summary: parts.join('；') }
}

/** 统一的钩子上报逻辑：控制台输出 + 回调页面记录 */
function report(hook, el, binding) {
  const meta = HOOK_META[hook]
  const { detail, summary } = describeBinding(binding)
  const at = Date.now()
  const clock = formatClockTime(at)
  const perf =
    typeof performance !== 'undefined' ? Math.round(performance.now() * 10) / 10 : 0
  const element = el?.tagName ? el.tagName.toLowerCase() : 'unknown'

  console.log(
    `[v-lifecycle] ${hook} | 时机：${meta.timing} | 绑定：${summary} | 时间：${clock}`,
    { hook, timing: meta.timing, element, binding: detail, at, perf, clock },
  )

  const onLog =
    binding?.value && typeof binding.value.onLog === 'function'
      ? binding.value.onLog
      : null
  onLog?.({ hook, timing: meta.timing, element, detail, summary, at, perf, clock })
}

/**
 * 完整生命周期日志指令。
 * 使用方式：v-lifecycle:panel.track="{ label: '演示目标元素', version, onLog }"
 */
export const vLifecycle = {
  /**
   * created 钩子
   * - 触发时机：元素属性或事件监听器应用之前调用，此时 el 已创建但尚未挂载到页面。
   * - 典型场景：只需要读取指令绑定信息就初始化内部状态。
   * - 常用操作：读取 binding.arg / modifiers / value，写入 WeakMap 缓存；不要在此测量 DOM。
   */
  created(el, binding) {
    report('created', el, binding)
  },

  /**
   * beforeMount 钩子
   * - 触发时机：元素即将插入父节点，DOM 尚未挂载到页面。
   * - 典型场景：挂载前最后一次调整元素初始状态。
   * - 常用操作：设置初始样式 / 属性；此时元素还不在文档中，尺寸测量结果为 0。
   */
  beforeMount(el, binding) {
    report('beforeMount', el, binding)
  },

  /**
   * mounted 钩子
   * - 触发时机：元素及其子节点都已插入页面，父子组件均挂载完成。
   * - 典型场景：需要访问真实 DOM、测量尺寸或绑定原生事件。
   * - 常用操作：focus()、getBoundingClientRect()、addEventListener、初始化第三方 DOM 库。
   */
  mounted(el, binding) {
    report('mounted', el, binding)
  },

  /**
   * beforeUpdate 钩子
   * - 触发时机：所在组件更新前调用，binding.value 已是最新值，但元素 DOM 仍是旧内容。
   * - 典型场景：DOM 更新前记录旧状态或与 binding.oldValue 做对比。
   * - 常用操作：保存更新前的滚动位置 / 尺寸，判断值的变化方向。
   */
  beforeUpdate(el, binding) {
    report('beforeUpdate', el, binding)
  },

  /**
   * updated 钩子
   * - 触发时机：所在组件及其子组件更新完成，元素 DOM 已同步为最新内容。
   * - 典型场景：内容变化后需要重新测量布局或同步第三方库。
   * - 常用操作：重新计算位置、更新图表；避免在这里修改响应式状态，否则可能造成循环更新。
   */
  updated(el, binding) {
    report('updated', el, binding)
  },

  /**
   * beforeUnmount 钩子
   * - 触发时机：元素即将从页面移除，此时仍可访问 DOM 与父节点。
   * - 典型场景：卸载前的收尾工作。
   * - 常用操作：保存状态、读取最终尺寸，为释放资源做准备。
   */
  beforeUnmount(el, binding) {
    report('beforeUnmount', el, binding)
  },

  /**
   * unmounted 钩子
   * - 触发时机：元素已从页面移除，指令绑定即将销毁。
   * - 典型场景：清理所有副作用，防止内存泄漏。
   * - 常用操作：removeEventListener、clearTimeout / clearInterval、disconnect 观察器、销毁第三方实例。
   */
  unmounted(el, binding) {
    report('unmounted', el, binding)
  },
}

export default vLifecycle
