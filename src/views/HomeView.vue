<script setup>
import LSlot from '@/components/learn/LSlot.vue';

import { useCounterStore } from '@/stores/counter';

import { ref, provide, onMounted } from 'vue'

const vFocus = {
  mounted: (el) => {
    el.focus()
  }
}
const vColor = {
  mounted: (el, binding, vnode) => {
    console.log(binding, vnode)
    el.style.color = 'blue'
  }
}

const counterStore = useCounterStore()

/**
 *
 * @param {number} a
 * @param {number} b
 */
function add (a, b) {
  return a + b
}

const triggerSubscribe = () => {
  counterStore.count = counterStore.count + 1
}

const triggerOnAction = () => {
  counterStore.increment()
}

const value = ref('')
provide('message', value)

onMounted(() => {
  let sum = add(1, 2)
  console.log(sum);
  console.log(counterStore);
  counterStore.increment()
})

</script>

<template>
  <a-card title="Home" class="home">
    <a-space direction="vertical" size="middle" class="home-body">
      <a-input v-focus v-model:value="value" placeholder="自动聚焦的输入框" />
      <l-slot v-color v-slot="slotProps">{{ slotProps.text }}</l-slot>
      <a-space>
        <a-button type="primary" @click="triggerSubscribe">触发 $subscribe</a-button>
        <a-button @click="triggerOnAction">触发 $onAction</a-button>
      </a-space>
    </a-space>
  </a-card>
</template>

<style lang="less" scoped>
.home {
  max-width: 720px;
  margin: 0 auto;
}

.home-body {
  width: 100%;
}
</style>
