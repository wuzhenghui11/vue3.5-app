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
  <a-space>
    <a-tag>#{{ item.id }}</a-tag>
    <a-typography-text strong>{{ item.name }}</a-typography-text>
    <a-input v-model:value="note" class="note" />
  </a-space>
</template>

<style lang="less" scoped>
.note {
  width: 240px;
}
</style>
