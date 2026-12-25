<template>
  <div class="app">
    <header class="app-header">
      <span class="app-kicker">Vue 3.5 · SSR · Lazy Hydration</span>
      <h1 class="app-title">异步组件的五种惰性水合（hydrate）策略</h1>
      <p class="app-sub">
        页面 HTML 由服务端 <code>renderToString</code> 输出，下方五个组件在首屏中都是静态
        HTML；只有对应策略的触发条件满足时，Vue 才会为它们绑定事件、切换为可交互状态。
      </p>
      <div class="app-hint">
        <strong>怎么看出“未水合”和“已水合”？</strong>
        未水合时面板显示橙色标记，点击“点击计数”按钮没有任何反应；水合后标记变绿，按钮可用并记录水合时间。
        另外，惰性水合延迟的是<strong>事件绑定</strong>，不是资源下载：组件 chunk 在页面水合开始时就会请求，
        但不会立即执行组件水合逻辑。
      </div>
      <div class="app-hint">
        <strong>验证 SSR 输出：</strong>
        执行 <code>curl -s http://127.0.0.1:5174/ | grep -c data-ssr-panel</code>
        应输出 5，说明五个面板的 HTML 都直接来自服务端。
      </div>
    </header>

    <IdleHydrateDemo />
    <VisibleHydrateDemo />
    <InteractionHydrateDemo />
    <MediaHydrateDemo />
    <CustomHydrateDemo />

    <section class="section-card">
      <h2 class="section-title">策略对比</h2>
      <div class="table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>策略</th>
              <th>触发时机</th>
              <th>适用场景</th>
              <th>优点</th>
              <th>注意事项</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>hydrateOnIdle</td>
              <td>浏览器空闲帧，或到达 timeout 上限</td>
              <td>次要信息区块、页脚推荐、帮助文案</td>
              <td>完全不阻塞首屏关键任务</td>
              <td>时机不可预测，必须设置 timeout 兜底</td>
            </tr>
            <tr>
              <td>hydrateOnVisible</td>
              <td>元素进入视口</td>
              <td>首屏之外的长列表、详情、评论区</td>
              <td>按需水合，首屏成本最低</td>
              <td>已在视口内会立即水合；rootMargin 会影响提前量</td>
            </tr>
            <tr>
              <td>hydrateOnInteraction</td>
              <td>click / mouseover / focusin / touchstart</td>
              <td>展开详情、弹窗触发器、收藏按钮</td>
              <td>用户真正需要时才加载交互逻辑</td>
              <td>必须显式传事件名数组，空数组不会触发</td>
            </tr>
            <tr>
              <td>hydrateOnMediaQuery</td>
              <td>媒体查询由不匹配变为匹配（或首屏即匹配）</td>
              <td>移动端专属导航、桌面端工具条</td>
              <td>按设备形态分配计算资源</td>
              <td>只水合一次，条件需与 CSS 断点保持一致</td>
            </tr>
            <tr>
              <td>hydrateOnCustom</td>
              <td>业务自定义判断通过</td>
              <td>权限控制、AB 实验、登录后模块</td>
              <td>可与任意业务条件组合，支持异步</td>
              <td>需自行处理一次性标记、清理函数与异常兜底</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="section-card">
      <h2 class="section-title">实现要点与验证方式</h2>
      <ul class="verify-list">
        <li>
          <strong>必须是 SSR 应用：</strong>客户端入口使用
          <code>createSSRApp(App).mount('#app')</code>；普通 <code>createApp</code>
          会清空服务端 HTML，hydrate 策略不会生效。
        </li>
        <li>
          <strong>异步组件定义：</strong>通过
          <code>defineAsyncComponent({ loader, hydrate })</code> 声明，<code>hydrate</code>
          接收 <code>(hydrateFn, forEach)</code>，调用 <code>hydrateFn()</code> 才真正水合。
        </li>
        <li>
          <strong>状态展示原理：</strong>子组件在 <code>onMounted</code>（水合时才会执行）里把状态切为已水合，
          因此 SSR 阶段输出的一定是“未水合”文案，不存在水合不匹配的风险。
        </li>
        <li>
          <strong>避免重复水合：</strong>内置策略内部都会在水合后移除监听 / 断开观察；自定义策略必须自行维护
          一次性标记与清理函数。
        </li>
        <li>
          <strong>生产建议：</strong>按真实交互路径选择策略，不要对首屏关键区块使用延迟水合，并配合
          <code>loadingComponent</code>、错误降级与埋点监控水合耗时。
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import IdleHydrateDemo from '@/demos/IdleHydrateDemo.vue'
import VisibleHydrateDemo from '@/demos/VisibleHydrateDemo.vue'
import InteractionHydrateDemo from '@/demos/InteractionHydrateDemo.vue'
import MediaHydrateDemo from '@/demos/MediaHydrateDemo.vue'
import CustomHydrateDemo from '@/demos/CustomHydrateDemo.vue'
</script>
