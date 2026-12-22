<template>
  <div class="demo">
    <a-typography-title :level="3">
      Demo 3 · Vue 3.5 新特性：getter 接收 previous 值
    </a-typography-title>

    <a-typography-paragraph>
      Vue 3.5 起，computed 的 getter 第一个参数是<b>上一次计算出的值</b>（首次为
      <code>undefined</code>）。函数写法与对象写法都支持：
    </a-typography-paragraph>

    <a-card size="small" class="block">
      <pre class="code">// 函数写法
computed((previous) => (count.value > previous ? count.value : previous))

// 对象写法（与项目现有 ComputedView 一致）
computed({ get(previous) { ... }, set(v) { ... } })</pre>
    </a-card>

    <a-card title="① 单调递增：值只升不降" size="small" class="block">
      <a-typography-paragraph>
        count：<b>{{ count }}</b>
        <a-space>
          <a-button size="small" @click="count++">+1</a-button>
          <a-button size="small" @click="count--">-1</a-button>
        </a-space>
      </a-typography-paragraph>
      <a-typography-paragraph>
        maxSeen（computed）：<b>{{ maxSeen }}</b> —— count 下降时它保持之前的最大值。
      </a-typography-paragraph>
    </a-card>

    <a-card title="② 阈值防抖：变化量小于 3 时保持上次的值" size="small" class="block">
      <a-typography-paragraph>
        raw：<b>{{ raw }}</b>
        <a-space>
          <a-button size="small" @click="raw += 1">+1</a-button>
          <a-button size="small" @click="raw += 5">+5</a-button>
          <a-button size="small" @click="raw -= 1">-1</a-button>
        </a-space>
      </a-typography-paragraph>
      <a-typography-paragraph>
        smoothed（computed）：<b>{{ smoothed }}</b> —— 变化 ≥3 才更新，否则沿用上一次。
      </a-typography-paragraph>
    </a-card>

    <a-card title="③ 保留最后一个有效值" size="small" class="block">
      <a-typography-paragraph>
        输入分数（0-100，非法时保持上一次合法值）：
        <a-input-number v-model:value="score" />
      </a-typography-paragraph>
      <a-typography-paragraph>
        validScore（computed）：<b>{{ validScore }}</b>
      </a-typography-paragraph>
      <a-alert
        type="warning"
        show-icon
        message="输入 120 或 -5 时，computed 不会返回非法值，而是返回 previous（上一次合法值）。"
      />
    </a-card>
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

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}

.demo {
.block {
  margin-bottom: 16px;
}
.code {
  background: @color-bg-muted;
  padding: 12px;
  border-radius: @radius-md;
  font-size: 13px;
  overflow-x: auto;
  margin: 0;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
}
</style>
