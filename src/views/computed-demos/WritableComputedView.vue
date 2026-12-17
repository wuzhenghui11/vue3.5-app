<template>
  <div class="demo">
    <h2>Demo 2 · 可写 computed（get / set）</h2>

    <section class="block">
      <h3>① 双向绑定 fullName，set 时拆分回 firstName / lastName</h3>
      <p>
        fullName（v-model 绑定 computed）：
        <input v-model="fullName" />
      </p>
      <p>底层 firstName：<b>{{ firstName }}</b>，lastName：<b>{{ lastName }}</b></p>
      <p class="tip">
        直接修改 input → 触发 computed 的 set → set 内把字符串按空格拆分成两个 ref。
      </p>
    </section>

    <section class="block">
      <h3>② set 做数据校验 / 归一化</h3>
      <p>
        温度（摄氏度，输入会被 clamp 到 -50 ~ 50）：
        <input type="number" v-model.number="celsius" />
      </p>
      <p>显示为华氏度（computed）：<b>{{ fahrenheit }}</b></p>
      <p>
        反向：输入华氏度
        <input type="number" v-model.number="fahrenheitInput" />
        → 写入 computed 触发 set，换算并 clamp 后写回 celsius。
      </p>
    </section>

    <section class="block">
      <h3>③ 用 set 实现“受控”开关</h3>
      <p>
        <label>
          <input type="checkbox" v-model="agree" />
          我已阅读并同意协议（同意后才能开启高级功能）
        </label>
      </p>
      <p>
        <label>
          <input type="checkbox" v-model="advancedEnabled" />
          开启高级功能
        </label>
        （未同意时勾选会被 set 拒绝，保持 false）
      </p>
      <p>当前 advancedEnabled 实际值：<b>{{ advancedEnabled }}</b></p>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// ① get 拼接，set 拆分
const firstName = ref('张')
const lastName = ref('三')
const fullName = computed({
  get() {
    return `${firstName.value} ${lastName.value}`
  },
  set(newValue) {
    const [first = '', last = ''] = String(newValue).trim().split(/\s+/)
    firstName.value = first
    lastName.value = last
  },
})

// ② set 归一化：clamp 范围
const celsius = ref(25)
const fahrenheit = computed(() => celsius.value * 9 / 5 + 32)

const fahrenheitInput = computed({
  get() {
    return fahrenheit.value
  },
  set(newF) {
    const c = (Number(newF) - 32) * 5 / 9
    // clamp 到 -50 ~ 50
    celsius.value = Math.min(50, Math.max(-50, c))
  },
})

// ③ 受控开关：依赖其他状态决定能否写入
const agree = ref(false)
const _advanced = ref(false)
const advancedEnabled = computed({
  get() {
    return _advanced.value
  },
  set(newVal) {
    // 未同意协议时禁止开启
    if (newVal && !agree.value) {
      _advanced.value = false
      return
    }
    _advanced.value = newVal
  },
})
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
.demo .tip {
  color: #888;
  font-size: 13px;
}
</style>
