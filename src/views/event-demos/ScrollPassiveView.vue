<template>
  <div class="demo">
    <h2>Demo · 事件处理：<code>@scroll.passive</code></h2>

    <section class="block">
      <h3>① 基本用法：用 @scroll.passive 监听滚动</h3>
      <p>滚动下面这个长内容盒子试试：</p>

      <div class="scroller" @scroll.passive="onScroll">
        <p v-for="i in 100" :key="i" class="line">第 {{ i }} 行内容</p>
      </div>

      <p>
        scrollTop：<b>{{ scrollTop }}px</b>，已触发 <b>{{ scrollCount }}</b> 次 scroll 事件
      </p>
      <div class="progress">
        <div class="bar" :style="{ width: progress + '%' }"></div>
      </div>
      <p class="tip">
        <code>@scroll.passive="fn"</code> 等价于
        <code>addEventListener('scroll', fn, { passive: true })</code>。
        它向浏览器承诺「回调里<b>不会</b>调用 <code>preventDefault()</code>」，
        浏览器因此可以不等 JS 回调执行完就直接滚动 → 滚动更流畅。
      </p>
    </section>

    <section class="block">
      <h3>② 可感知差异：passive vs 非 passive（用 wheel 演示）</h3>
      <p class="tip">
        scroll 事件本身不可取消，passive 的收益主要体现在
        <code>wheel</code> / <code>touchmove</code> 这类<b>可取消、且会阻塞滚动</b>的事件上。
        下面两个盒子的 wheel 回调都执行约 <b>30ms</b> 的同步耗时任务，请用鼠标滚轮分别滚动对比：
      </p>

      <div class="pair">
        <div class="col">
          <h4>@wheel（非 passive）</h4>
          <div class="scroller small" @wheel="onHeavyWheel">
            <p v-for="i in 50" :key="i" class="line">卡 {{ i }}</p>
          </div>
          <p class="desc">
            浏览器必须<b>等回调跑完</b>才能决定是否滚动 → 滚轮一卡一卡的。
            已触发 {{ heavyCount }} 次。
          </p>
        </div>
        <div class="col">
          <h4>@wheel.passive</h4>
          <div class="scroller small" @wheel.passive="onHeavyWheelPassive">
            <p v-for="i in 50" :key="i" class="line">顺 {{ i }}</p>
          </div>
          <p class="desc">
            浏览器<b>不等回调</b>直接滚动 → 同样耗时的回调下滚动依旧流畅。
            已触发 {{ heavyPassiveCount }} 次。
          </p>
        </div>
      </div>
    </section>

    <section class="block">
      <h3>③ passive 下 preventDefault() 会被忽略</h3>
      <p>
        下面盒子的 <code>@wheel.passive</code> 回调里<b>每次都调用</b>
        <code>e.preventDefault()</code>，但滚动依然正常进行（浏览器会忽略它，
        控制台可能打印 <code>Unable to preventDefault inside passive event listener</code> 警告）。
      </p>
      <div class="scroller small" @wheel.passive="onTryPrevent">
        <p v-for="i in 50" :key="i" class="line">防不住 {{ i }}</p>
      </div>
      <p>回调里已尝试 preventDefault <b>{{ preventTries }}</b> 次 —— 滚动完全不受影响。</p>
    </section>

    <section class="block">
      <h3>小结</h3>
      <ul class="summary">
        <li>监听滚动只是为了「读取位置 / 做联动」时，加 <code>.passive</code> 是零成本性能优化。</li>
        <li>回调里需要 <code>preventDefault()</code> 时，<b>不能</b>用 <code>.passive</code>。</li>
        <li>Chrome 已默认把 window/document 上的 <code>wheel</code>、<code>touchstart</code>、<code>touchmove</code> 监听器视为 passive，Vue 的 <code>.passive</code> 让这一意图显式化。</li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// ① 基础：@scroll.passive 监听滚动位置
const scrollTop = ref(0)
const scrollCount = ref(0)
const scrollMax = ref(1)

const progress = computed(() => Math.min(100, Math.round((scrollTop.value / scrollMax.value) * 100)))

function onScroll(e) {
  scrollCount.value++
  scrollTop.value = Math.round(e.target.scrollTop)
  scrollMax.value = e.target.scrollHeight - e.target.clientHeight || 1
}

// ② 耗时回调对比：模拟真实业务里的重计算
const heavyCount = ref(0)
const heavyPassiveCount = ref(0)

function busyWork(ms) {
  const start = performance.now()
  let n = 0
  while (performance.now() - start < ms) {
    n++
  }
  return n
}

function onHeavyWheel() {
  heavyCount.value++
  busyWork(30)
}

function onHeavyWheelPassive() {
  heavyPassiveCount.value++
  busyWork(30)
}

// ③ passive 下 preventDefault 无效
const preventTries = ref(0)

function onTryPrevent(e) {
  preventTries.value++
  // passive 监听器中调用 preventDefault 会被浏览器忽略
  e.preventDefault()
}
</script>

<style scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
  line-height: 1.8;
}
.demo h2 {
  margin: 0 0 12px;
}
.demo .block {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}
.demo h3 {
  margin: 0 0 8px;
}
.demo h4 {
  margin: 0 0 8px;
}
.demo .scroller {
  height: 200px;
  overflow-y: auto;
  border: 1px solid #ccc;
  border-radius: 6px;
  padding: 8px 12px;
  margin-bottom: 8px;
}
.demo .scroller.small {
  height: 140px;
}
.demo .line {
  margin: 0;
  padding: 6px 0;
  border-bottom: 1px dashed #f0f0f0;
}
.demo .progress {
  height: 8px;
  background: #eee;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}
.demo .bar {
  height: 100%;
  background: #42b883;
  transition: width 0.1s linear;
}
.demo .pair {
  display: flex;
  gap: 16px;
}
.demo .pair .col {
  flex: 1;
  min-width: 0;
}
.demo .desc {
  font-size: 13px;
  color: #666;
}
.demo .tip {
  background: #fff8e6;
  border: 1px solid #ffe0a0;
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 13px;
}
.demo .summary {
  margin: 0;
  padding-left: 20px;
}
.demo code {
  background: #f5f5f5;
  padding: 1px 4px;
  border-radius: 3px;
}
</style>
