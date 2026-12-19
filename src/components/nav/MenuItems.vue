<template>
  <template v-for="node in nodes" :key="node.path">
    <!-- 有子菜单：渲染为 a-sub-menu -->
    <a-sub-menu v-if="node.children.length" :key="node.path">
      <template #title>
        <RouterLink v-if="node.route" :to="node.path" class="menu-title-link" @click.stop>
          {{ node.label }}
        </RouterLink>
        <span v-else>{{ node.label }}</span>
      </template>

      <!-- 自身也有页面时，补一个「总览」项用于高亮与直达 -->
      <a-menu-item v-if="node.route" :key="`${node.path}__self`">
        <RouterLink :to="node.path">总览 · {{ node.label }}</RouterLink>
      </a-menu-item>

      <MenuItems :nodes="node.children" />
    </a-sub-menu>

    <!-- 叶子节点 -->
    <a-menu-item v-else :key="node.path">
      <RouterLink :to="node.path">{{ node.label }}</RouterLink>
    </a-menu-item>
  </template>
</template>

<script setup>
import { RouterLink } from 'vue-router'

defineOptions({ name: 'MenuItems' })

defineProps({
  nodes: {
    type: Array,
    required: true,
  },
})
</script>
