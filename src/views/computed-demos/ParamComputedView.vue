<template>
  <div class="demo">
    <a-typography-title :level="3">
      Demo 4 · 参数化 computed（computed 返回函数）+ 链式依赖
    </a-typography-title>

    <a-card title="① computed 返回一个函数：实现“按参数查询”" size="small" class="block">
      <a-typography-paragraph>
        选择用户：
        <a-select v-model:value="selectedId" class="field">
          <a-select-option v-for="u in users" :key="u.id" :value="u.id">{{ u.name }}</a-select-option>
        </a-select>
      </a-typography-paragraph>
      <a-typography-paragraph>
        当前选中：<b>{{ currentUser?.name }}</b>（年龄 {{ currentUser?.age }}）
      </a-typography-paragraph>
      <a-typography-paragraph>
        <a-button size="small" @click="growSelected">给当前用户 +1 岁</a-button>
        （修改底层数据，currentUser 会响应式更新）
      </a-typography-paragraph>
      <a-alert type="info" show-icon>
        <template #message>
          关键点：<code>getUserById</code> 这个 computed 缓存的是<b>函数本身</b>； 函数内部访问了
          <code>users</code>，所以它仍然是响应式的——users 变化时函数会被重新创建， 依赖它的
          <code>currentUser</code> 也会跟着更新。
        </template>
      </a-alert>
    </a-card>

    <a-card title="② 链式依赖：computed 依赖另一个 computed" size="small" class="block">
      <a-typography-paragraph>
        <code>currentUser</code> 依赖 <code>getUserById</code>（computed）和
        <code>selectedId</code>（ref）。
      </a-typography-paragraph>
      <a-typography-paragraph>
        再派生出 <code>canVote</code>（是否年满 18）：
        <a-tag :color="canVote ? 'success' : 'default'">{{ canVote ? '可以' : '不可以' }}</a-tag>
      </a-typography-paragraph>
      <a-alert type="info" show-icon>
        <template #message>
          一个 computed 可以依赖其他 computed / ref / reactive，形成派生链。
          任意底层数据变化，整条链会按依赖顺序精确重算，未受影响的环节命中缓存。
        </template>
      </a-alert>
    </a-card>

    <a-card title="③ 直接用返回的函数做即时查询（不经过选中态）" size="small" class="block">
      <a-descriptions size="small" :column="1" bordered>
        <a-descriptions-item label="查 id=2 的用户">
          {{ getUserById(2)?.name }}
        </a-descriptions-item>
        <a-descriptions-item label="查 id=99（不存在）">
          {{ getUserById(99)?.name ?? '无' }}
        </a-descriptions-item>
      </a-descriptions>
    </a-card>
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
