<template>
  <div class="demo">
    <h2>Demo 3 · Vue 3.5 新特性：getter 接收 previous 值</h2>
    <p class="lead">
      Vue 3.5 起，computed 的 getter 第一个参数是<b>上一次计算出的值</b>（首次为
      <code>undefined</code>）。函数写法与对象写法都支持：
    </p>
    <pre class="code">// 函数写法
computed((previous) => (count.value > previous ? count.value : previous))

// 对象写法（与项目现有 ComputedView 一致）
computed({ get(previous) { ... }, set(v) { ... } })</pre>

    <section class="block">
      <h3>① 单调递增：值只升不降</h3>
      <p>count：{{ count }} <button @click="count++">+1</button> <button @click="count--">-1</button></p>
      <p>
        maxSeen（computed）：<b>{{ maxSeen }}</b> —— count 下降时它保持之前的最大值。
      </p>
    </section>

    <section class="block">
      <h3>② 阈值防抖：变化量小于 3 时保持上次的值</h3>
      <p>raw：{{ raw }} <button @click="raw += 1">+1</button> <button @click="raw += 5">+5</button> <button @click="raw -= 1">-1</button></p>
      <p>
        smoothed（computed）：<b>{{ smoothed }}</b> —— 变化 ≥3 才更新，否则沿用上一次。
      </p>
    </section>

    <section class="block">
      <h3>③ 保留最后一个有效值</h3>
      <p>
        输入分数（0-100，非法时保持上一次合法值）：
        <input type="number" v-model.number="score" />
      </p>
      <p>validScore（computed）：<b>{{ validScore }}</b></p>
      <p class="tip">输入 120 或 -5 时，computed 不会返回非法值，而是返回 previous（上一次合法值）。</p>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// ① 单调递增：首次 prev 为 undefined，用 -Infinity 兜底让 count 胜出
const count = ref(3)
const maxSeen = computed((prev) => Math.max(count.value, prev ?? -Infinity))

// ② 阈值防抖：与上一次的差值 >= 3 才更新
const raw = ref(10)
const smoothed = computed((prev) => {
  const cur = raw.value
  if (prev === undefined) return cur
  if (Math.abs(cur - prev) >= 3) return cur
  return prev
})

// ③ 保留最后一个有效值：非法输入沿用上一次合法值
const score = ref(60)
const validScore = computed((prev) => {
  const v = score.value
  if (typeof v === 'number' && !Number.isNaN(v) && v >= 0 && v <= 100) {
    return v
  }
  return prev ?? 0
})
</script>

<style scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
  line-height: 1.8;
}
.demo .lead {
  color: #555;
}
.demo .code {
  background: #f5f5f5;
  padding: 12px;
  border-radius: 6px;
  font-size: 13px;
  overflow-x: auto;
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
.demo input {
  padding: 4px 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
.demo button {
  padding: 2px 10px;
  cursor: pointer;
  margin-right: 4px;
}
.demo .tip {
  color: #888;
  font-size: 13px;
}
</style>
