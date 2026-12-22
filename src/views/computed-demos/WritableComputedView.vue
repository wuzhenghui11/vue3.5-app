<template>
  <div class="demo">
    <a-typography-title :level="3">Demo 2 · 可写 computed（get / set）</a-typography-title>

    <a-card title="① 双向绑定 fullName，set 时拆分回 firstName / lastName" size="small" class="block">
      <a-typography-paragraph>
        fullName（v-model 绑定 computed）：
        <a-input v-model:value="fullName" class="field" />
      </a-typography-paragraph>
      <a-typography-paragraph>
        底层 firstName：<b>{{ firstName }}</b>，lastName：<b>{{ lastName }}</b>
      </a-typography-paragraph>
      <a-alert
        type="info"
        show-icon
        message="直接修改 input → 触发 computed 的 set → set 内把字符串按空格拆分成两个 ref。"
      />
    </a-card>

    <a-card title="② set 做数据校验 / 归一化" size="small" class="block">
      <a-typography-paragraph>
        温度（摄氏度，输入会被 clamp 到 -50 ~ 50）：
        <a-input-number v-model:value="celsius" />
      </a-typography-paragraph>
      <a-typography-paragraph>
        显示为华氏度（computed）：<b>{{ fahrenheit }}</b>
      </a-typography-paragraph>
      <a-typography-paragraph>
        反向：输入华氏度
        <a-input-number v-model:value="fahrenheitInput" />
        → 写入 computed 触发 set，换算并 clamp 后写回 celsius。
      </a-typography-paragraph>
    </a-card>

    <a-card title="③ 用 set 实现“受控”开关" size="small" class="block">
      <a-typography-paragraph>
        <a-checkbox v-model:checked="agree">
          我已阅读并同意协议（同意后才能开启高级功能）
        </a-checkbox>
      </a-typography-paragraph>
      <a-typography-paragraph>
        <a-checkbox v-model:checked="advancedEnabled">开启高级功能</a-checkbox>
        （未同意时勾选会被 set 拒绝，保持 false）
      </a-typography-paragraph>
      <a-typography-paragraph>
        当前 advancedEnabled 实际值：<b>{{ advancedEnabled }}</b>
      </a-typography-paragraph>
    </a-card>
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
  width: 200px;
}
}
</style>
