<template>
  <a-card size="small" class="l-slot">
    <a-space direction="vertical" size="small">
      <a-typography-text>123</a-typography-text>
      <a-typography-text>
        <slot :text="'数据'">356</slot>
      </a-typography-text>
      <a-typography-text>{{ message }}</a-typography-text>
    </a-space>
  </a-card>
</template>

<script setup>
import { inject } from 'vue';
const message = inject('message')

</script>
