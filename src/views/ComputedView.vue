<template>
  <a-card size="small" title="computed 的 get(previous) / set(newValue)">
    <a-space>
      <a-typography-text>{{ alwaysSmall }}</a-typography-text>
      <a-button type="primary" @click="alwaysSmall = 5">Set alwaysSmall to 5</a-button>
    </a-space>
  </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
const count = ref(2)
const alwaysSmall = computed({
  get (previous) {
    if (count.value <= 3) {
      return count.value
    }
    return previous
  },
  set (newValue) {
    count.value = newValue * 2
  }
})
</script>
