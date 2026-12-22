<template>
  <div class="demo">
    <a-typography-title :level="2">Demo 2 · 动态值绑定（选项由数据源生成 + 实时联动）</a-typography-title>

    <a-alert type="info" show-icon class="lead">
      <template #message>
        选项来自数据源时，用 <code>v-for</code> 生成 <code>&lt;option&gt;</code> /
        <code>&lt;input&gt;</code>，并用 <code>:value</code>（而不是静态
        <code>value</code>）绑定「原始值」。当数据源变化导致选项增减时，
        还需要主动校正已选值，避免出现「选中了不存在的选项」。
      </template>
    </a-alert>

    <a-card title="① 省份 → 城市：选项动态生成 + 值实时联动" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item label="省份：">
          <a-select v-model:value="selectedProvince" class="field-control">
            <a-select-option v-for="p in provinces" :key="p.id" :value="p.id">
              {{ p.name }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="城市：">
          <a-select v-model:value="selectedCity" class="field-control">
            <a-select-option v-for="city in cityOptions" :key="city" :value="city">
              {{ city }}
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
      <a-typography-paragraph type="secondary">
        切换省份后，<code>cityOptions</code>（computed）立即重建；<code>watch</code>
        检测到原来的城市已不在新选项中，就自动切换到新列表的第一项。
      </a-typography-paragraph>
    </a-card>

    <a-card title="② 复选框组：选项来自数据源，支持动态禁用" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item label="技能：">
          <a-checkbox-group v-model:value="selectedSkills">
            <a-checkbox
              v-for="skill in skillOptions"
              :key="skill.id"
              :value="skill.id"
              :disabled="skill.disabled"
            >
              {{ skill.label }}
              <a-typography-text v-if="skill.disabled" type="danger">（已禁用）</a-typography-text>
            </a-checkbox>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button @click="toggleGo">切换 Go 的禁用状态</a-button>
            <a-typography-text type="secondary">
              先勾选 Go，再点按钮禁用：选中值会被自动清理，不会残留无效项。
            </a-typography-text>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="③ 下拉绑定对象：选项本身就是数据源里的对象" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item label="套餐：">
          <a-select v-model:value="selectedPlan" class="field-control">
            <a-select-option v-for="plan in plans" :key="plan.id" :value="plan">
              {{ plan.name }}（¥{{ plan.price }}/月）
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
      <a-typography-paragraph type="secondary">
        用 <code>:value="plan"</code> 后，<code>v-model</code> 拿到的是<b>整个对象</b>，
        而不是字符串；Vue 内部通过值缓存保留对象引用。
      </a-typography-paragraph>
      <a-typography-paragraph>当前对象：<code>{{ selectedPlan }}</code></a-typography-paragraph>
    </a-card>

    <a-card title="实时摘要（把 id / 对象还原成可读信息）" size="small" class="block">
      <a-descriptions :column="1" size="small" bordered class="summary">
        <a-descriptions-item label="地区">
          {{ summary.province }} / {{ summary.city }}
        </a-descriptions-item>
        <a-descriptions-item label="技能">
          {{ summary.skills.length ? summary.skills.join('、') : '（未选）' }}
        </a-descriptions-item>
        <a-descriptions-item label="套餐">{{ summary.plan }}</a-descriptions-item>
      </a-descriptions>
      <pre class="code">{{ rawJson }}</pre>
    </a-card>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

// ---------- ① 数据源：省份 → 城市 ----------
const provinces = [
  { id: 'gd', name: '广东省', cities: ['广州市', '深圳市', '珠海市'] },
  { id: 'zj', name: '浙江省', cities: ['杭州市', '宁波市', '温州市'] },
  { id: 'sc', name: '四川省', cities: ['成都市', '绵阳市'] },
]

const selectedProvince = ref('gd')
const selectedCity = ref('深圳市')

// 城市选项完全由当前省份推导
const cityOptions = computed(
  () => provinces.find((p) => p.id === selectedProvince.value)?.cities ?? [],
)

// 核心：选项变化时校正已选值（值联动的关键一步）
watch(selectedProvince, () => {
  if (!cityOptions.value.includes(selectedCity.value)) {
    selectedCity.value = cityOptions.value[0] ?? ''
  }
})

// ---------- ② 技能：选项来自数据源，可动态禁用 ----------
const skillOptions = ref([
  { id: 'vue', label: 'Vue', disabled: false },
  { id: 'ts', label: 'TypeScript', disabled: false },
  { id: 'go', label: 'Go', disabled: true },
  { id: 'rust', label: 'Rust', disabled: false },
])

const selectedSkills = ref(['vue'])

function toggleGo() {
  const go = skillOptions.value.find((s) => s.id === 'go')
  if (go) go.disabled = !go.disabled
}

// 选项可用性变化后，清理已失效的选中值
watch(
  skillOptions,
  () => {
    const enabledIds = skillOptions.value.filter((s) => !s.disabled).map((s) => s.id)
    const next = selectedSkills.value.filter((id) => enabledIds.includes(id))
    if (next.length !== selectedSkills.value.length) {
      selectedSkills.value = next
    }
  },
  { deep: true },
)

// ---------- ③ 套餐：选项是对象 ----------
const plans = [
  { id: 'free', name: '免费版', price: 0 },
  { id: 'pro', name: '专业版', price: 99 },
  { id: 'team', name: '团队版', price: 299 },
]

// 直接持有对象引用
const selectedPlan = ref(plans[1])

// ---------- 摘要 ----------
const summary = computed(() => {
  const province = provinces.find((p) => p.id === selectedProvince.value)
  const skills = skillOptions.value
    .filter((s) => selectedSkills.value.includes(s.id))
    .map((s) => s.label)

  return {
    province: province?.name ?? '—',
    city: selectedCity.value || '—',
    skills,
    plan: selectedPlan.value
      ? `${selectedPlan.value.name}（¥${selectedPlan.value.price}/月）`
      : '未选择',
  }
})

const rawJson = computed(() =>
  JSON.stringify(
    {
      provinceId: selectedProvince.value,
      city: selectedCity.value,
      skillIds: selectedSkills.value,
      plan: selectedPlan.value,
    },
    null,
    2,
  ),
)
</script>

<style lang="less" scoped>
.demo {
  max-width: 840px;
  margin: 0 auto;
}

.lead {
  margin-bottom: 16px;
}

.block {
  margin-bottom: 16px;
}

.field-control {
  width: 240px;
}

.summary {
  margin-bottom: 12px;
}

.code {
  margin: 0;
  padding: 12px;
  border-radius: @radius-md;
  background: @color-bg-muted;
  font-size: 13px;
  overflow-x: auto;
}
</style>
