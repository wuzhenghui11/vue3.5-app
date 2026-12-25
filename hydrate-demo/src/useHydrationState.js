import { ref } from 'vue'

/**
 * 记录某个异步组件是否完成水合。
 * 水合前状态由 SSR HTML 决定（静态展示），水合时子组件通过 notify 回调通知父级。
 */
export function useHydrationState() {
  const hydrated = ref(false)
  const hydratedAt = ref('')
  const note = ref('')

  function markHydrated(payload = {}) {
    if (hydrated.value) return
    hydrated.value = true
    hydratedAt.value = payload.at || ''
    note.value = `${payload.strategy || '组件'} 完成水合，事件监听已绑定`
    console.info(`[Hydration] ${note.value}（${hydratedAt.value}）`)
  }

  return { hydrated, hydratedAt, note, markHydrated }
}
