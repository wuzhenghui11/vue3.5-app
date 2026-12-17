<template>
  <div class="demo">
    <h2>Demo 4 · 参数化 computed（computed 返回函数）+ 链式依赖</h2>

    <section class="block">
      <h3>① computed 返回一个函数：实现“按参数查询”</h3>
      <p>
        选择用户：
        <select v-model="selectedId">
          <option v-for="u in users" :key="u.id" :value="u.id">{{ u.name }}</option>
        </select>
      </p>
      <p>当前选中：<b>{{ currentUser?.name }}</b>（年龄 {{ currentUser?.age }}）</p>
      <p>
        <button @click="growSelected">给当前用户 +1 岁</button>
        （修改底层数据，currentUser 会响应式更新）
      </p>
      <p class="tip">
        关键点：<code>getUserById</code> 这个 computed 缓存的是<b>函数本身</b>；
        函数内部访问了 <code>users</code>，所以它仍然是响应式的——users 变化时函数会被重新创建，
        依赖它的 <code>currentUser</code> 也会跟着更新。
      </p>
    </section>

    <section class="block">
      <h3>② 链式依赖：computed 依赖另一个 computed</h3>
      <p>
        <code>currentUser</code> 依赖 <code>getUserById</code>（computed）和
        <code>selectedId</code>（ref）。
      </p>
      <p>
        再派生出 <code>canVote</code>（是否年满 18）：<b>{{ canVote ? '可以' : '不可以' }}</b>
      </p>
      <p class="tip">
        一个 computed 可以依赖其他 computed / ref / reactive，形成派生链。
        任意底层数据变化，整条链会按依赖顺序精确重算，未受影响的环节命中缓存。
      </p>
    </section>

    <section class="block">
      <h3>③ 直接用返回的函数做即时查询（不经过选中态）</h3>
      <p>查 id=2 的用户：<b>{{ getUserById(2)?.name }}</b></p>
      <p>查 id=99（不存在）：<b>{{ getUserById(99)?.name ?? '无' }}</b></p>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const users = ref([
  { id: 1, name: '小明', age: 17 },
  { id: 2, name: '小红', age: 22 },
  { id: 3, name: '小刚', age: 16 },
])

const selectedId = ref(1)

// ① computed 返回一个函数：把“查询逻辑”本身缓存起来
//    注意这里不能写成 computed((id) => users.value.find(...))，
//    因为 computed 的 getter 只会在依赖变化时调用，不会按 id 传参。
const getUserById = computed(() => {
  return (id) => users.value.find((u) => u.id === id)
})

// ② 链式：currentUser 依赖上面的 computed + selectedId
const currentUser = computed(() => getUserById.value(selectedId.value))

// 再派生一层
const canVote = computed(() => !!currentUser.value && currentUser.value.age >= 18)

function growSelected() {
  const u = currentUser.value
  if (u) u.age++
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
.demo select,
.demo button {
  padding: 4px 8px;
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
