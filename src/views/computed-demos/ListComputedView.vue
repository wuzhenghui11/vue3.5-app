<template>
  <div class="demo">
    <a-typography-title :level="3">
      Demo 5 · computed 处理列表：过滤 / 排序 / 统计（多步管道）
    </a-typography-title>

    <a-card title="数据源" size="small" class="block">
      <a-space wrap>
        <span>
          关键字：
          <a-input v-model:value="keyword" placeholder="搜索标题" class="field" />
        </span>
        <span>
          状态：
          <a-select v-model:value="filter" class="field">
            <a-select-option value="all">全部</a-select-option>
            <a-select-option value="active">未完成</a-select-option>
            <a-select-option value="done">已完成</a-select-option>
          </a-select>
        </span>
        <span>
          排序：
          <a-select v-model:value="sortBy" class="field">
            <a-select-option value="default">默认</a-select-option>
            <a-select-option value="title">按标题</a-select-option>
            <a-select-option value="priority">按优先级</a-select-option>
          </a-select>
        </span>
      </a-space>
      <a-space wrap class="add">
        <span>
          新增：
          <a-input
            v-model:value="newTitle"
            placeholder="回车添加"
            class="field"
            @keyup.enter="addTodo"
          />
        </span>
        <a-button type="primary" size="small" @click="addTodo">添加</a-button>
      </a-space>
    </a-card>

    <a-card title="派生结果（全部由 computed 自动联动）" size="small" class="block">
      <a-descriptions size="small" :column="4" bordered>
        <a-descriptions-item label="总数">{{ total }}</a-descriptions-item>
        <a-descriptions-item label="匹配">{{ filteredTodos.length }}</a-descriptions-item>
        <a-descriptions-item label="已完成">{{ stats.done }}</a-descriptions-item>
        <a-descriptions-item label="未完成">{{ stats.active }}</a-descriptions-item>
        <a-descriptions-item label="完成率">{{ stats.rate }}%</a-descriptions-item>
      </a-descriptions>

      <a-list size="small" bordered :data-source="visibleTodos" class="todo-list">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-space>
              <a-checkbox :checked="item.done" @change="toggle(item)" />
              <a-typography-text :delete="item.done">
                [{{ item.priority }}] {{ item.title }}
              </a-typography-text>
            </a-space>
            <template #actions>
              <a-button type="link" danger size="small" @click="remove(item.id)">删除</a-button>
            </template>
          </a-list-item>
        </template>
      </a-list>
      <a-typography-text v-if="visibleTodos.length === 0" type="secondary">
        （无匹配项）
      </a-typography-text>
    </a-card>

    <a-card title="依赖关系" size="small" class="block">
      <pre class="code">todos ─┬─> filteredTodos（按关键字 + 状态过滤）
       │        │
       │        └─> visibleTodos（在 filteredTodos 基础上排序）
       │
       └─> stats（总数 / 完成数 / 完成率）

keyword / filter / sortBy 也作为依赖参与对应环节</pre>
      <a-alert type="info" show-icon class="note">
        <template #message>
          任意输入变化只会重算受影响的 computed：例如只改排序，
          <code>filteredTodos</code> 命中缓存不重算，只重算 <code>visibleTodos</code>。
        </template>
      </a-alert>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'

const todos = reactive([
  { id: 1, title: '学习 computed', done: true, priority: 1 },
  { id: 2, title: '写 demo', done: false, priority: 2 },
  { id: 3, title: '跑通路由', done: false, priority: 3 },
])

const keyword = ref('')
const filter = ref('all') // all | active | done
const sortBy = ref('default') // default | title | priority
const newTitle = ref('')
let nextId = 4

// ① 过滤：依赖 todos / keyword / filter
const filteredTodos = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return todos.filter((t) => {
    const matchKw = !kw || t.title.toLowerCase().includes(kw)
    const matchStatus =
      filter.value === 'all' ||
      (filter.value === 'done' ? t.done : !t.done)
    return matchKw && matchStatus
  })
})

// ② 排序：基于 filteredTodos 再排序（链式）。注意返回新数组，不修改原数组
const visibleTodos = computed(() => {
  const list = filteredTodos.value.slice()
  if (sortBy.value === 'title') {
    list.sort((a, b) => a.title.localeCompare(b.title, 'zh'))
  } else if (sortBy.value === 'priority') {
    list.sort((a, b) => a.priority - b.priority)
  }
  return list
})

// ③ 统计：独立的另一组派生
const total = computed(() => todos.length)
const stats = computed(() => {
  const done = todos.filter((t) => t.done).length
  const active = todos.length - done
  const rate = todos.length ? Math.round((done / todos.length) * 100) : 0
  return { done, active, rate }
})

// 变更源数据的方法
function addTodo() {
  const title = newTitle.value.trim()
  if (!title) return
  todos.push({ id: nextId++, title, done: false, priority: 2 })
  newTitle.value = ''
}
function toggle(t) {
  t.done = !t.done
}
function remove(id) {
  const i = todos.findIndex((t) => t.id === id)
  if (i !== -1) todos.splice(i, 1)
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
.add {
  margin-top: 12px;
}
.todo-list {
  margin-top: 12px;
}
.note {
  margin-top: 12px;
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
