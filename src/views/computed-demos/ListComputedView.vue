<template>
  <div class="demo">
    <h2>Demo 5 · computed 处理列表：过滤 / 排序 / 统计（多步管道）</h2>

    <section class="block">
      <h3>数据源</h3>
      <p>
        关键字：
        <input v-model="keyword" placeholder="搜索标题" />
        状态：
        <select v-model="filter">
          <option value="all">全部</option>
          <option value="active">未完成</option>
          <option value="done">已完成</option>
        </select>
        排序：
        <select v-model="sortBy">
          <option value="default">默认</option>
          <option value="title">按标题</option>
          <option value="priority">按优先级</option>
        </select>
      </p>
      <p>
        新增：
        <input v-model="newTitle" @keyup.enter="addTodo" placeholder="回车添加" />
        <button @click="addTodo">添加</button>
      </p>
    </section>

    <section class="block">
      <h3>派生结果（全部由 computed 自动联动）</h3>
      <p>
        共 {{ total }} 条，匹配 {{ filteredTodos.length }} 条，
        其中已完成 <b>{{ stats.done }}</b> / 未完成 <b>{{ stats.active }}</b>，
        完成率 <b>{{ stats.rate }}%</b>。
      </p>
      <ul>
        <li v-for="t in visibleTodos" :key="t.id">
          <label>
            <input type="checkbox" :checked="t.done" @change="toggle(t)" />
            <span :class="{ done: t.done }">[{{ t.priority }}] {{ t.title }}</span>
          </label>
          <button class="del" @click="remove(t.id)">删除</button>
        </li>
        <li v-if="visibleTodos.length === 0" class="empty">（无匹配项）</li>
      </ul>
    </section>

    <section class="block">
      <h3>依赖关系</h3>
      <pre class="code">todos ─┬─> filteredTodos（按关键字 + 状态过滤）
       │        │
       │        └─> visibleTodos（在 filteredTodos 基础上排序）
       │
       └─> stats（总数 / 完成数 / 完成率）

keyword / filter / sortBy 也作为依赖参与对应环节</pre>
      <p class="tip">
        任意输入变化只会重算受影响的 computed：例如只改排序，
        <code>filteredTodos</code> 命中缓存不重算，只重算 <code>visibleTodos</code>。
      </p>
    </section>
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
.demo input,
.demo select,
.demo button {
  padding: 4px 8px;
}
.demo ul {
  list-style: none;
  padding: 0;
  margin: 0;
}
.demo li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  border-bottom: 1px dashed #eee;
}
.demo li .done {
  text-decoration: line-through;
  color: #999;
}
.demo li .del {
  border: none;
  background: transparent;
  color: #c00;
  cursor: pointer;
}
.demo li .empty {
  justify-content: center;
  color: #999;
  border-bottom: none;
}
.demo .code {
  background: #f5f5f5;
  padding: 12px;
  border-radius: 6px;
  font-size: 13px;
  overflow-x: auto;
}
.demo .tip {
  color: #888;
  font-size: 13px;
}
.demo code {
  background: #f5f5f5;
  padding: 1px 4px;
  border-radius: 3px;
}
</style>
