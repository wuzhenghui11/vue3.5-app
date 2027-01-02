<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 导航守卫与 Navigation Failures</a-typography-title>

    <a-typography-paragraph>
      点击下方按钮会从本页发起 <code>router.push()</code>。被中止 / 取消 / 重复的导航不会抛错，
      而是让 <code>push</code> 的 Promise <b>resolve 成一个 NavigationFailure</b>；
      守卫中抛错或 Promise 被 reject 时，<code>push</code> 会 <b>reject</b>，并触发
      <code>router.onError</code>。右侧日志同时展示 <code>afterEach</code> 与
      <code>onError</code> 收到的内容。
    </a-typography-paragraph>

    <a-alert type="info" show-icon class="tip">
      <template #message>
        演示用守卫在进入本页时注册、离开时自动注销；目标页通过
        <code>query.case</code> 告诉守卫要触发哪种情形。
      </template>
    </a-alert>

    <div class="layout">
      <div class="scenarios">
        <a-card v-for="item in scenarios" :key="item.key" size="small" class="scenario" :title="item.title" :data-scenario="item.key">
          <p class="desc">{{ item.desc }}</p>
          <pre class="code">{{ item.code }}</pre>
          <a-button
            type="primary"
            size="small"
            :loading="item.key === 'cancelled' && cancelledRunning"
            :data-scenario-run="item.key"
            @click="run(item)"
          >
            触发
          </a-button>
        </a-card>

        <a-card size="small" class="scenario" title="组件内守卫：beforeRouteEnter">
          <p class="desc">
            进入 <code>/router/nav-guard/protected</code> 时，若携带
            <code>?deny=1</code>，页面内的 <code>beforeRouteEnter</code> 返回 false，导航被中止。
          </p>
          <div class="row">
            <a-button type="primary" size="small" @click="enterProtected(true)">带 deny=1 进入（拦截）</a-button>
            <a-button size="small" @click="enterProtected(false)">正常进入</a-button>
          </div>
        </a-card>

        <a-card size="small" class="scenario" title="组件内守卫：beforeRouteLeave">
          <p class="desc">
            <code>/router/nav-guard/editor</code> 页面有「未保存修改」状态，勾选后离开时
            <code>onBeforeRouteLeave</code>（即 <code>beforeRouteLeave</code>）弹窗询问，取消则拦截。
          </p>
          <a-button type="primary" size="small" @click="go('/router/nav-guard/editor')">前往编辑页体验</a-button>
        </a-card>
      </div>

      <a-card class="log-panel" size="small" title="守卫日志（afterEach / onError）">
        <template #extra>
          <a-button size="small" @click="clearDemoLog">清空</a-button>
        </template>
        <a-empty v-if="demoLog.length === 0" description="暂无日志，点击左侧按钮触发" />
        <ul v-else class="log">
          <li v-for="entry in demoLog" :key="entry.id">
            <span class="time">{{ entry.time }}</span>
            <a-tag :color="entry.source === 'router.onError' ? 'red' : 'blue'">
              {{ entry.source }}
            </a-tag>
            <span class="target">{{ entry.target }}</span>
            <div class="result">{{ entry.result }}</div>
          </li>
        </ul>
      </a-card>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  demoLog,
  clearDemoLog,
  describeNavigationResult,
  runCancelledNavigationDemo,
  setupNavGuardDemo,
} from '@/router/navGuardDemo'

const router = useRouter()
const cancelledRunning = ref(false)
let teardown = () => {}

onMounted(() => {
  teardown = setupNavGuardDemo(router)
})
onUnmounted(() => {
  teardown()
})

const about = '/router/nav-guard/about'

const scenarios = [
  {
    key: 'abort-false',
    title: '1. 全局守卫返回 false',
    desc: 'beforeEach 返回 false，导航被中止，push resolve 为 aborted 类型的 NavigationFailure。',
    code: `router.beforeEach((to) => {
  if (to.query.case === 'abort-false') return false
})`,
    location: { path: about, query: { case: 'abort-false' } },
  },
  {
    key: 'abort-next',
    title: '2. 全局守卫调用 next(false)',
    desc: 'next() 风格的等价写法：调用 next(false) 中止导航。',
    code: `router.beforeEach((to, from, next) => {
  if (to.query.case === 'abort-next') {
    next(false)
    return
  }
  next()
})`,
    location: { path: about, query: { case: 'abort-next' } },
  },
  {
    key: 'throw',
    title: '3. 守卫中抛出错误',
    desc: '抛错不是 NavigationFailure：router.onError 被调用，push 的 Promise 被 reject。',
    code: `router.beforeEach((to) => {
  if (to.query.case === 'throw') {
    throw new Error('全局守卫中主动抛出的错误')
  }
})`,
    location: { path: about, query: { case: 'throw' } },
  },
  {
    key: 'redirect',
    title: '4. 守卫中重定向到其他路由',
    desc: '返回一个路由位置：原导航被放弃，自动发起新导航到 about 页（本页会卸载）。',
    code: `router.beforeEach((to) => {
  if (to.query.case === 'redirect') {
    return { path: '/router/nav-guard/about', query: { redirected: '1' } }
  }
})`,
    location: { path: about, query: { case: 'redirect' } },
  },
  {
    key: 'reject',
    title: '5. 异步守卫返回被 reject 的 Promise',
    desc: 'await 后的守卫返回 rejected Promise，效果等同于抛错。',
    code: `router.beforeEach(async (to) => {
  if (to.query.case === 'reject') {
    return Promise.reject(new Error('rejected'))
  }
})`,
    location: { path: about, query: { case: 'reject' } },
  },
  {
    key: 'cancelled',
    title: '6. 导航被更新的导航取消',
    desc:
      '先发起一个耗时 800ms 的导航，紧接着再发起一次新导航，前者 resolve 为 cancelled。' +
      '这里的第二次导航仍指向本演示页（仅更新 query），所以页面不会卸载，可以直接在右侧看到两条结果；' +
      '如果把第二次导航换成其他路由，取消语义完全相同，只是演示页会被替换。',
    code: `const first = router.push({
  path: '/router/nav-guard',
  query: { case: 'slow' }, // 全局守卫等待 800ms
})
await nextTick() // 确保慢导航已经进入守卫
const second = router.push({
  path: '/router/nav-guard', // 仍是演示页，只更新 query
  query: { cancelled: '1' },
})
// first → cancelled(4)；second → 成功；演示页不会卸载`,
    location: 'cancelled',
  },
  {
    key: 'duplicated',
    title: '7. 重复导航到当前路由',
    desc: '目标与当前路由完全一致，resolve 为 duplicated，不会重新进入页面。',
    code: `const failure = await router.push('/router/nav-guard')
// isNavigationFailure(failure, NavigationFailureType.duplicated) === true`,
    location: 'duplicated',
  },
]

async function run(item) {
  if (item.location === 'cancelled') {
    await runCancelledScenario()
    return
  }
  if (item.location === 'duplicated') {
    record('push(当前路由)', describeNavigationResult(await router.push('/router/nav-guard')))
    return
  }
  await navigate(item.location)
}

/**
 * 「被更新的导航取消」场景：
 * 两次导航的目标都是演示页，第二次只修改 query，
 * 因此演示页不会卸载，push().then 的结果能持续显示在日志面板中。
 */
async function runCancelledScenario() {
  // 防止连续点击导致多组并发导航互相干扰
  if (cancelledRunning.value) return
  cancelledRunning.value = true
  try {
    const { firstResult, secondResult } = await runCancelledNavigationDemo(router)
    record('push(慢导航 ?case=slow)', describeNavigationResult(firstResult))
    record('push(新导航 ?cancelled=1)', describeNavigationResult(secondResult))
  } finally {
    cancelledRunning.value = false
  }
}

async function navigate(location) {
  try {
    const result = await router.push(location)
    record(`push(${location.path}${location.query?.case ? `?case=${location.query.case}` : ''})`, describeNavigationResult(result))
  } catch (error) {
    // 场景 3 / 5：守卫抛错或 reject 时 push 会 reject，这里做页面级兜底处理
    record(`push(${location.path})`, `push 被 reject：${error.message}`)
  }
}

function record(target, result) {
  demoLog.unshift({
    id: Date.now() + Math.random(),
    time: new Date().toLocaleTimeString(),
    source: 'push().then / catch',
    target,
    result,
  })
}

function enterProtected(deny) {
  navigate({ path: '/router/nav-guard/protected', query: deny ? { deny: '1' } : {} })
}

function go(path) {
  navigate({ path })
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;
}
.tip {
  margin: 12px 0;
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 16px;
  margin-top: 16px;
}
.scenarios {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.scenario {
  .desc {
    margin-bottom: 8px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
}
.code {
  margin: 0 0 8px;
  padding: 8px 10px;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.5;
  background: @color-bg-muted;
  border-radius: @radius-sm;
}
.log-panel {
  position: sticky;
  top: 16px;
  align-self: start;
}
.log {
  max-height: 70vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  li {
    padding: 8px 0;
    border-bottom: 1px solid @color-border-light;
  }
  .time {
    margin-right: 6px;
    font-size: 12px;
    color: @color-text-secondary;
  }
  .target {
    font-size: 12px;
    word-break: break-all;
  }
  .result {
    margin-top: 2px;
    font-size: 12px;
    word-break: break-all;
  }
}
@media (max-width: 991px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .log-panel {
    position: static;
  }
}
</style>
