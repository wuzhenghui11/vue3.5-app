<template>
  <div class="panel panel-row">
    <div class="panel-head">
      <span>子组件实例</span>
      <a-tag color="blue">defineProps 工厂 + defineModel</a-tag>
    </div>

    <div class="rows">
      <div class="row panel-row">
        <span class="label">tags（✅ 工厂）</span>
        <span class="value tag-value">{{ tagsView.join(' / ') }}</span>
        <a-button size="small" class="add-tag" @click="addTag">添加标签</a-button>
      </div>

      <div class="row panel-row">
        <span class="label">profile（✅ 工厂）</span>
        <span class="value profile-value">{{ profileView.name }} · Lv.{{ profileView.level }}</span>
        <a-button size="small" class="level-up" @click="levelUp">等级 +1</a-button>
      </div>

      <div class="row panel-row bad">
        <span class="label">legacyItems（❌ 未包装）</span>
        <span class="value legacy-value">
          {{ legacyView.join(' / ') }}（共 {{ legacyView.length }} 项）
        </span>
        <a-button size="small" danger class="pollute-legacy" @click="polluteLegacy">
          污染共享数组
        </a-button>
      </div>

      <div class="row panel-row">
        <span class="label">defineModel（✅ 工厂）</span>
        <span class="value model-value">{{ selected.join(' / ') }}</span>
        <a-button size="small" class="add-selected" @click="addSelected">添加模型项</a-button>
      </div>
    </div>

    <a-typography-paragraph type="secondary" class="tip">
      为便于观察共享引用，下面用 <code>reactive(props.xxx)</code> 让修改能实时刷新视图；
      生产代码中不应直接修改 prop，应通过 emit 交给父组件。
    </a-typography-paragraph>
  </div>
</template>

<script setup>
import { reactive } from 'vue'

const props = defineProps({
  // ✅ 数组默认值用工厂函数：每个实例初始化时调用一次，拿到独立数组
  tags: {
    type: Array,
    default: () => ['vue', 'vite'],
  },
  // ✅ 对象默认值同理：每个实例各自拥有一个新对象
  profile: {
    type: Object,
    default: () => ({ name: '访客', level: 1 }),
  },
  // ❌ 错误示例：直接写数组字面量，所有实例共享同一个引用（仅用于演示问题）
  legacyItems: {
    type: Array,
    // eslint-disable-next-line vue/require-valid-default-prop -- 有意保留错误写法，用于演示共享引用的副作用
    default: [],
  },
})

// 仅用于让修改能触发渲染：工厂返回的新数组各实例不同，
// 而未包装的 default: [] 在所有实例中是同一个原始数组（reactive 会返回同一个代理）
const tagsView = reactive(props.tags)
const profileView = reactive(props.profile)
const legacyView = reactive(props.legacyItems)

// ✅ defineModel 的默认值同样支持工厂函数：未从父组件传值时使用独立默认数组
const selected = defineModel('selected', {
  type: Array,
  default: () => ['默认项'],
})

function addTag() {
  tagsView.push(`标签${tagsView.length + 1}`)
}

function levelUp() {
  profileView.level += 1
}

function polluteLegacy() {
  // 未包装的数组被所有实例共享：实例 A 修改后，实例 B 与后续新建实例都会看到
  legacyView.push(`污染${legacyView.length + 1}`)
}

function addSelected() {
  // defineModel 的 setter 会自动 emit('update:selected', 新值)，父组件绑定值随之同步
  selected.value = [...selected.value, `模型项${selected.value.length + 1}`]
}
</script>

<style lang="less" scoped>
.panel {
  padding: 16px;
  background: @color-bg-subtle;
  border: 1px solid @color-border-light;
  border-radius: @radius-lg;
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.rows {
  display: grid;
  gap: 8px;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 8px 10px;
  background: @color-white;
  border: 1px solid @color-border-light;
  border-left: 3px solid #52c41a;
  border-radius: @radius-md;
}

.row.bad {
  border-left-color: #ff4d4f;
}

.label {
  min-width: 160px;
  font-weight: 600;
}

.value {
  margin-right: auto;
  font-variant-numeric: tabular-nums;
}

.tip {
  margin: 12px 0 0;
}
</style>
