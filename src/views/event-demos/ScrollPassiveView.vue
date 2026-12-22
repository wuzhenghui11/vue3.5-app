<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 事件处理：<code>@scroll.passive</code></a-typography-title>

    <a-card title="① 基本用法：用 @scroll.passive 监听滚动" size="small" class="block">
      <a-typography-paragraph>滚动下面这个长内容盒子试试：</a-typography-paragraph>

      <div class="scroller" @scroll.passive="onScroll">
        <p v-for="i in 100" :key="i" class="line">第 {{ i }} 行内容</p>
      </div>

      <a-descriptions :column="2" size="small" bordered class="stats">
        <a-descriptions-item label="scrollTop">{{ scrollTop }}px</a-descriptions-item>
        <a-descriptions-item label="scroll 事件次数">{{ scrollCount }}</a-descriptions-item>
      </a-descriptions>

      <a-progress :percent="progress" :show-info="false" size="small" />

      <a-alert type="info" show-icon class="tip">
        <template #message>
          <code>@scroll.passive="fn"</code> 等价于
          <code>addEventListener('scroll', fn, { passive: true })</code>。
          它向浏览器承诺「回调里<b>不会</b>调用 <code>preventDefault()</code>」，
          浏览器因此可以不等 JS 回调执行完就直接滚动 → 滚动更流畅。
        </template>
      </a-alert>
    </a-card>

    <a-card title="② 可感知差异：passive vs 非 passive（用 wheel 演示）" size="small" class="block">
      <a-alert type="info" show-icon class="tip">
        <template #message>
          scroll 事件本身不可取消，passive 的收益主要体现在
          <code>wheel</code> / <code>touchmove</code> 这类<b>可取消、且会阻塞滚动</b>的事件上。
          下面两个盒子的 wheel 回调都执行约 <b>30ms</b> 的同步耗时任务，请用鼠标滚轮分别滚动对比：
        </template>
      </a-alert>

      <a-row :gutter="16">
        <a-col :span="12">
          <a-typography-title :level="5">@wheel（非 passive）</a-typography-title>
          <div class="scroller small" @wheel="onHeavyWheel">
            <p v-for="i in 50" :key="i" class="line">卡 {{ i }}</p>
          </div>
          <a-typography-paragraph type="secondary">
            浏览器必须<b>等回调跑完</b>才能决定是否滚动 → 滚轮一卡一卡的。
            已触发 {{ heavyCount }} 次。
          </a-typography-paragraph>
        </a-col>
        <a-col :span="12">
          <a-typography-title :level="5">@wheel.passive</a-typography-title>
          <div class="scroller small" @wheel.passive="onHeavyWheelPassive">
            <p v-for="i in 50" :key="i" class="line">顺 {{ i }}</p>
          </div>
          <a-typography-paragraph type="secondary">
            浏览器<b>不等回调</b>直接滚动 → 同样耗时的回调下滚动依旧流畅。
            已触发 {{ heavyPassiveCount }} 次。
          </a-typography-paragraph>
        </a-col>
      </a-row>
    </a-card>

    <a-card title="③ passive 下 preventDefault() 会被忽略" size="small" class="block">
      <a-typography-paragraph>
        下面盒子的 <code>@wheel.passive</code> 回调里<b>每次都调用</b>
        <code>e.preventDefault()</code>，但滚动依然正常进行（浏览器会忽略它，
        控制台可能打印 <code>Unable to preventDefault inside passive event listener</code> 警告）。
      </a-typography-paragraph>
      <div class="scroller small" @wheel.passive="onTryPrevent">
        <p v-for="i in 50" :key="i" class="line">防不住 {{ i }}</p>
      </div>
      <a-typography-paragraph>
        回调里已尝试 preventDefault <b>{{ preventTries }}</b> 次 —— 滚动完全不受影响。
      </a-typography-paragraph>
      <a-statistic title="preventDefault 尝试次数" :value="preventTries" />
    </a-card>

    <a-card title="小结" size="small" class="block">
      <a-space direction="vertical" size="small">
        <a-typography-text>
          · 监听滚动只是为了「读取位置 / 做联动」时，加 <code>.passive</code> 是零成本性能优化。
        </a-typography-text>
        <a-typography-text>
          · 回调里需要 <code>preventDefault()</code> 时，<b>不能</b>用 <code>.passive</code>。
        </a-typography-text>
        <a-typography-text>
          · Chrome 已默认把 window/document 上的 <code>wheel</code>、<code>touchstart</code>、<code>touchmove</code>
          监听器视为 passive，Vue 的 <code>.passive</code> 让这一意图显式化。
        </a-typography-text>
      </a-space>
    </a-card>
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

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
.block {
  margin-bottom: 16px;
}
.scroller {
  height: 200px;
  overflow-y: auto;
  padding: 4px 8px;
}
.scroller.small {
  height: 140px;
}
.line {
  margin: 0;
  padding: 4px 0;
}
.stats {
  margin-bottom: 8px;
}
.tip {
  margin: 12px 0;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
</style>
