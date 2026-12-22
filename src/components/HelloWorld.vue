<script setup>
defineProps({
  msg: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <a-card class="greetings" :bordered="false">
    <a-typography-title :level="1">{{ msg }}</a-typography-title>
    <a-typography-paragraph class="intro">
      You’ve successfully created a project with
      <a-typography-link href="https://vite.dev/" target="_blank" rel="noopener">Vite</a-typography-link>
      +
      <a-typography-link href="https://vuejs.org/" target="_blank" rel="noopener">Vue 3</a-typography-link>.
    </a-typography-paragraph>
  </a-card>
</template>

<style lang="less" scoped>
.greetings {
  max-width: 720px;
  margin: 0 auto;
  text-align: center;
}

.intro {
  font-size: 16px;
}
</style>
