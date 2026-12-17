<template>
  <div>
    {{ alwaysSmall }}
    <button @click="alwaysSmall = 5">Set alwaysSmall to 5</button>
  </div>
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

<style lang="scss" scoped>
</style>
