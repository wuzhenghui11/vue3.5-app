<script setup>
import { ref } from 'vue'

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
})

// 局部状态：只在组件实例“创建时”根据 item 初始化一次，之后不随 props 变化。
// 用它来观察：当列表数据重排时，组件实例（及其内部状态）到底是跟着数据项走，
// 还是被按位置原地复用。
const note = ref(`我是「${props.item.name}」的备注`)
</script>

<template>
  <div class="row">
    <span class="id">#{{ item.id }}</span>
    <span class="name">{{ item.name }}</span>
    <input class="note" v-model="note" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px dashed #eee;
}
.id {
  color: #888;
  font-size: 12px;
  width: 36px;
}
.name {
  font-weight: 600;
  width: 48px;
}
.note {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
</style>
