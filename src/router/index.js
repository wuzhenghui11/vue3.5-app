import {
  createRouter,
  isNavigationFailure,
  NavigationFailureType,
  /* createWebHistory */ createWebHashHistory,
} from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import HomeView from '@/views/HomeView.vue'
const AboutView = import('@/views/AboutView.vue')

// 顶部进度条：隐藏右上角旋转 spinner，让进度条更简洁
NProgress.configure({ showSpinner: false, minimum: 0.1, speed: 400, trickleSpeed: 200 })

// about 页面里单文件组件有自定义的块 plugin-test 有自定义的插件 pluginTest 去处理这个块 这里打印看数据解构
AboutView.then((result) => {
  console.log(result, 'about 自定义快')
});

const router = createRouter({
  // history: createWebHistory(import.meta.env.BASE_URL),
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: '首页' },
    },
    {
      path: '/about',
      name: 'about',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => AboutView,
      meta: { title: '关于' },
      // children: [
      //   {
      //     path: '',
      //     name: 'home',
      //     component: HomeView
      //   }
      // ]
    },
    {
      path: '/settings',
      name: 'settings',
      // 系统设置页：当前提供主题设置（护眼模式开关）
      component: () => import('@/views/SettingsView.vue'),
      meta: { title: '系统设置' },
    },
    {
      path: '/computed',
      name: 'computed',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('@/views/ComputedView.vue'),
      meta: { title: 'Computed 总览' },
    },
    {
      path: '/computed/basic',
      name: 'computed-basic',
      component: () => import('@/views/computed-demos/BasicComputedView.vue'),
      meta: { title: '基础用法 + 缓存' },
    },
    {
      path: '/computed/writable',
      name: 'computed-writable',
      component: () => import('@/views/computed-demos/WritableComputedView.vue'),
      meta: { title: '可写 computed' },
    },
    {
      path: '/computed/previous',
      name: 'computed-previous',
      component: () => import('@/views/computed-demos/PreviousValueView.vue'),
      meta: { title: 'getter 取上一次值' },
    },
    {
      path: '/computed/param',
      name: 'computed-param',
      component: () => import('@/views/computed-demos/ParamComputedView.vue'),
      meta: { title: '参数化 computed' },
    },
    {
      path: '/computed/list',
      name: 'computed-list',
      component: () => import('@/views/computed-demos/ListComputedView.vue'),
      meta: { title: '列表派生' },
    },
    {
      path: '/list/in-place',
      name: 'list-in-place',
      component: () => import('@/views/list-demos/ListInPlaceView.vue'),
      meta: { title: '就地更新（无 key）' },
    },
    {
      path: '/list/keyed',
      name: 'list-keyed',
      component: () => import('@/views/list-demos/ListKeyedView.vue'),
      meta: { title: '使用 :key' },
    },
    {
      path: '/event/scroll-passive',
      name: 'event-scroll-passive',
      component: () => import('@/views/event-demos/ScrollPassiveView.vue'),
      meta: { title: 'scroll.passive' },
    },
    {
      path: '/event/key-aliases',
      name: 'event-key-aliases',
      component: () => import('@/views/event-demos/KeyAliasesView.vue'),
      meta: { title: '按键别名' },
    },
    {
      path: '/form/basic',
      name: 'form-basic',
      component: () => import('@/views/form-demos/BasicFormBinding.vue'),
      meta: { title: '基础表单绑定' },
    },
    {
      path: '/form/dynamic',
      name: 'form-dynamic',
      component: () => import('@/views/form-demos/DynamicValueBinding.vue'),
      meta: { title: '动态值绑定' },
    },
    {
      path: '/form/complex',
      name: 'form-complex',
      component: () => import('@/views/form-demos/ComplexValueBinding.vue'),
      meta: { title: '复杂值绑定' },
    },
    {
      path: '/watch/effect-async',
      name: 'watch-effect-async',
      component: () => import('@/views/watch-demos/WatchEffectAsyncView.vue'),
      meta: { title: 'watchEffect 异步依赖' },
    },
    {
      path: '/watch/cleanup',
      name: 'watch-cleanup',
      component: () => import('@/views/watch-demos/WatcherCleanupView.vue'),
      meta: { title: '侦听器副作用清理' },
    },
    {
      path: '/watch/timing',
      name: 'watch-timing',
      component: () => import('@/views/watch-demos/WatcherTimingView.vue'),
      meta: { title: '侦听器触发时机' },
    },
    {
      path: '/component/expose-async',
      name: 'component-expose-async',
      component: () => import('@/views/component-demos/ExposeAsyncView.vue'),
      meta: { title: '异步 setup 的 defineExpose' },
    },
    {
      path: '/component/is-attr',
      name: 'component-is-attr',
      component: () => import('@/views/component-demos/IsAttributeView.vue'),
      meta: { title: 'is 属性动态组件' },
    },
    {
      path: '/component/prop-destructure',
      name: 'component-prop-destructure',
      component: () => import('@/views/component-demos/PropDestructureView.vue'),
      meta: { title: '解构 prop 的响应性' },
    },
    {
      path: '/component/one-way-flow',
      name: 'component-one-way-flow',
      component: () => import('@/views/component-demos/OneWayFlowView.vue'),
      meta: { title: '单向数据流' },
    },
    {
      path: '/component/props-validation',
      name: 'component-props-validation',
      component: () => import('@/views/component-demos/PropsValidationView.vue'),
      meta: { title: 'Props 校验' },
    },
    {
      path: '/component/event-validation',
      name: 'component-event-validation',
      component: () => import('@/views/component-demos/EventValidationView.vue'),
      meta: { title: '事件校验' },
    },
    {
      path: '/component/prop-defaults',
      name: 'component-prop-defaults',
      component: () => import('@/views/component-demos/PropDefaultsView.vue'),
      meta: { title: '默认值工厂' },
    },
    {
      path: '/component/attr-fallthrough',
      name: 'component-attr-fallthrough',
      component: () => import('@/views/component-demos/AttrFallthroughView.vue'),
      meta: { title: 'Attribute 透传' },
    },
    {
      path: '/component/async-component',
      name: 'component-async',
      component: () => import('@/views/component-demos/AsyncComponentView.vue'),
      meta: { title: '异步组件懒加载' },
    },
    {
      path: '/composables/shared-filter',
      name: 'composables-shared-filter',
      component: () => import('@/views/composables-demos/SharedFilterView.vue'),
      meta: { title: '状态共享 useSharedFilter' },
    },
    {
      path: '/composables/scroll-progress',
      name: 'composables-scroll-progress',
      component: () => import('@/views/composables-demos/ScrollProgressView.vue'),
      meta: { title: '副作用处理 useScrollProgress' },
    },
    {
      path: '/composables/async-data',
      name: 'composables-async-data',
      component: () => import('@/views/composables-demos/AsyncDataView.vue'),
      meta: { title: '业务封装 useAsyncData' },
    },
    {
      path: '/directive/lifecycle',
      name: 'directive-lifecycle',
      component: () => import('@/views/directive-demos/DirectiveLifecycleView.vue'),
      meta: { title: '指令生命周期' },
    },
    {
      path: '/plugin/examples',
      name: 'plugin-examples',
      component: () => import('@/views/plugin-demos/PluginExamplesView.vue'),
      meta: { title: 'Vue 插件示例' },
    },
    // 示例：路由记录同时包含 children 与 redirect 时必须提供 component
    {
      path: '/router/nested-redirect',
      name: 'router-nested-redirect',
      // 父级组件提供嵌套的 <RouterView /> 作为子路由渲染出口
      component: () => import('@/views/router-demos/NestedRedirectLayout.vue'),
      // 访问父路径时重定向到默认子路由
      redirect: '/router/nested-redirect/overview',
      meta: { title: '嵌套路由 + redirect' },
      children: [
        {
          path: 'overview',
          name: 'router-nested-redirect-overview',
          component: () => import('@/views/router-demos/NestedRedirectOverview.vue'),
          meta: { title: '默认子路由（overview）' },
        },
        {
          path: 'detail',
          name: 'router-nested-redirect-detail',
          component: () => import('@/views/router-demos/NestedRedirectDetail.vue'),
          meta: { title: '子路由（detail）' },
        },
      ],
    },
    // 示例：导航守卫与各类 navigation failures（全局守卫在进入演示页时注册，见 src/router/navGuardDemo.js）
    {
      path: '/router/nav-guard',
      name: 'router-nav-guard',
      component: () => import('@/views/nav-guard-demos/NavGuardDemoView.vue'),
      meta: { title: '导航守卫与 Navigation Failures' },
    },
    {
      path: '/router/nav-guard/about',
      name: 'router-nav-guard-about',
      component: () => import('@/views/nav-guard-demos/NavGuardAboutView.vue'),
      meta: { title: '守卫目标页 About' },
    },
    {
      path: '/router/nav-guard/protected',
      name: 'router-nav-guard-protected',
      component: () => import('@/views/nav-guard-demos/NavGuardProtectedView.vue'),
      meta: { title: 'beforeRouteEnter 拦截' },
    },
    {
      path: '/router/nav-guard/editor',
      name: 'router-nav-guard-editor',
      component: () => import('@/views/nav-guard-demos/NavGuardEditorView.vue'),
      meta: { title: 'beforeRouteLeave 拦截' },
    },
    // 演示「隐藏路由」：存在但不会出现在菜单中
    {
      path: '/hidden-demo',
      name: 'hidden-demo',
      redirect: '/',
      meta: { hidden: true, title: '隐藏页面' },
    },
    // 404 兜底路由：同样不进入菜单
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: '/',
      meta: { hidden: true, title: '404' },
    },
  ],
})

// 路由切换开始：启动进度条
router.beforeEach(() => {
  NProgress.start()
})

// 路由切换完成（包含失败场景）：结束进度条，并用 meta.title 同步标签页标题
router.afterEach((to, from, failure) => {
  // 被新的导航「取消」时交给新导航的进度条接管，避免把正在进行的进度条提前收起
  if (!isNavigationFailure(failure, NavigationFailureType.cancelled)) {
    NProgress.done()
  }
  if (to.meta?.title) {
    document.title = to.meta.title
  }
})

// 路由导航过程中抛出异常时，同样收尾进度条，避免进度条卡住不消失
router.onError(() => {
  NProgress.done()
})

export default router
