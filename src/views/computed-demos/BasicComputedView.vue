<template>
  <div class="demo">
    <a-typography-title :level="3">Demo 1 · 基础 computed（派生值 + 缓存 + 惰性）</a-typography-title>

    <a-card title="① 派生值：从 firstName / lastName 计算 fullName" size="small" class="block">
      <a-typography-paragraph>
        firstName：<a-input v-model:value="firstName" class="field" />
      </a-typography-paragraph>
      <a-typography-paragraph>
        lastName：<a-input v-model:value="lastName" class="field" />
      </a-typography-paragraph>
      <a-typography-paragraph>
        fullName（computed）：<b>{{ fullName }}</b>
      </a-typography-paragraph>
    </a-card>

    <a-card title="② 缓存：getter 只在依赖变化时重新执行" size="small" class="block">
      <a-typography-paragraph>
        count：<b>{{ count }}</b>，<a-button size="small" @click="count++">count +1</a-button>
      </a-typography-paragraph>
      <a-typography-paragraph>
        下面多次读取 double（{{ double }} / {{ double }} / {{ double }}）， getter 实际只执行了
        <b>{{ runCount }}</b> 次。
      </a-typography-paragraph>
      <a-typography-paragraph>
        <a-button size="small" @click="triggerRead">再读取一次 double（不改变依赖）</a-button>
        读取后 getter 仍执行 <b>{{ runCount }}</b> 次（命中缓存）。
      </a-typography-paragraph>
    </a-card>

    <a-card title="③ 惰性：只有被访问时才计算" size="small" class="block">
      <a-typography-paragraph>
        <code>lazyValue</code> 依赖 count，但创建时<b>不会</b>立即执行 getter。
        当前是否已被访问：<b>{{ hasAccessed ? '是' : '否' }}</b>
      </a-typography-paragraph>
      <a-typography-paragraph>
        <a-button size="small" @click="accessLazy">访问 lazyValue</a-button>
        访问结果：<b>{{ hasAccessed ? lazyValue : '（未访问）' }}</b>
      </a-typography-paragraph>
    </a-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// ① 基础派生
const firstName = ref('张')
const lastName = ref('三')
const fullName = computed(() => `${firstName.value} ${lastName.value}`)

// ② 缓存演示：getter 内部记录执行次数（故意在 getter 内写 ref 以统计调用次数）
const count = ref(1)
const runCount = ref(0)
const double = computed(() => {
  // eslint-disable-next-line vue/no-side-effects-in-computed-properties
  runCount.value++
  return count.value * 2
})
function triggerRead() {
  // 仅读取，不改变依赖，computed 命中缓存，runCount 不会增加
  void double.value
}

// ③ 惰性演示：computed 创建后不立即执行，首次访问才执行
const hasAccessed = ref(false)
const lazyValue = computed(() => count.value + 100)
function accessLazy() {
  hasAccessed.value = true
  // 这里触发首次计算
  void lazyValue.value
}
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
.field {
  width: 160px;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
}
</style>
