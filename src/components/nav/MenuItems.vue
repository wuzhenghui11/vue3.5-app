<template>
  <template v-for="node in nodes" :key="node.path">
    <!--
      v-if / v-else 放在 <template> 上，避免两个分支的菜单组件共用同一个 key
      触发 Vue 的「v-if/else branches must use unique keys」诊断。
      菜单组件的 key 仍需保留为路由路径：高亮（selectedKeys）与展开（openKeys）都依赖它。
    -->
    <template v-if="node.children.length">
      <!-- 有子菜单：渲染为 a-sub-menu -->
      <a-sub-menu :key="node.path">
        <template #title>
          <!-- 分组标题：包裹全宽容器，保证悬停标题任意位置都能触发 tooltip -->
          <a-tooltip
            :title="tooltip ? node.label : ''"
            placement="right"
            :mouse-enter-delay="0"
          >
            <span class="menu-title-wrap">
              <RouterLink v-if="node.route" :to="node.path" class="menu-title-link" @click.stop>
                {{ node.label }}
              </RouterLink>
              <span v-else>{{ node.label }}</span>
            </span>
          </a-tooltip>
        </template>

        <!-- 自身也有页面时，补一个「总览」项用于高亮与直达 -->
        <a-menu-item v-if="node.route" :key="`${node.path}__self`">
          <a-tooltip
            :title="tooltip ? `总览 · ${node.label}` : ''"
            placement="right"
            :mouse-enter-delay="0.15"
          >
            <RouterLink :to="node.path">总览 · {{ node.label }}</RouterLink>
          </a-tooltip>
        </a-menu-item>

        <MenuItems :nodes="node.children" :tooltip="tooltip" />
      </a-sub-menu>
    </template>

    <template v-else>
      <!-- 叶子节点 -->
      <a-menu-item :key="node.path">
        <a-tooltip
          :title="tooltip ? node.label : ''"
          placement="right"
          :mouse-enter-delay="0.15"
        >
          <RouterLink :to="node.path">{{ node.label }}</RouterLink>
        </a-tooltip>
      </a-menu-item>
    </template>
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
  // 是否显示菜单项文字提示：默认开启；需要关闭时由父级传入 false
  tooltip: {
    type: Boolean,
    default: true,
  },
})
</script>

<style scoped>
/* 分组标题包裹层占满整行，扩大 hover 命中区域 */
.menu-title-wrap {
  display: flex;
  align-items: center;
  width: 100%;
}
</style>
