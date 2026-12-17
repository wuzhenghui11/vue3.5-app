<template>
  <div class="demo">
    <h2>Demo 1 · 基础 computed（派生值 + 缓存 + 惰性）</h2>

    <section class="block">
      <h3>① 派生值：从 firstName / lastName 计算 fullName</h3>
      <p>
        firstName：
        <input v-model="firstName" />
      </p>
      <p>
        lastName：
        <input v-model="lastName" />
      </p>
      <p>
        fullName（computed）：<b>{{ fullName }}</b>
      </p>
    </section>

    <section class="block">
      <h3>② 缓存：getter 只在依赖变化时重新执行</h3>
      <p>count：{{ count }}，<button @click="count++">count +1</button></p>
      <p>
        下面多次读取 double（{{ double }} / {{ double }} / {{ double }}），
        getter 实际只执行了 <b>{{ runCount }}</b> 次。
      </p>
      <p>
        <button @click="triggerRead">再读取一次 double（不改变依赖）</button>
        读取后 getter 仍执行 <b>{{ runCount }}</b> 次（命中缓存）。
      </p>
    </section>

    <section class="block">
      <h3>③ 惰性：只有被访问时才计算</h3>
      <p>
        <code>lazyValue</code> 依赖 count，但创建时<b>不会</b>立即执行 getter。
        当前是否已被访问：<b>{{ hasAccessed ? '是' : '否' }}</b>
      </p>
      <p>
        <button @click="accessLazy">访问 lazyValue</button>
        访问结果：<b>{{ hasAccessed ? lazyValue : '（未访问）' }}</b>
      </p>
    </section>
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

<style scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
  line-height: 1.8;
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
  padding: 4px 12px;
  cursor: pointer;
}
</style>
