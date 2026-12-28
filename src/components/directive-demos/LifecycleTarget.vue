<template>
  <div
    v-lifecycle:panel.track="{ label: '演示目标元素', version, onLog }"
    class="lifecycle-target"
    data-lifecycle-target
    :data-version="version"
  >
    <div class="target-head">
      <span class="target-directive">v-lifecycle:panel.track</span>
      <span class="target-version" data-target-version>version = {{ version }}</span>
    </div>
    <p class="target-content" data-target-content>{{ content }}</p>
    <p class="target-tip">
      该元素由子组件 LifecycleTarget 渲染：日志列表更新不会引起它重新渲染；
      只有 content / version 变化时才会触发 beforeUpdate → updated。
    </p>
  </div>
</template>

<script setup>
import { vLifecycle } from '@/directives/lifecycleLog'

defineOptions({
  name: 'LifecycleTarget',
})

defineProps({
  // 目标元素展示的文本内容
  content: { type: String, required: true },
  // 版本号：每次更新递增，便于在日志中对比 binding.value 与 binding.oldValue
  version: { type: Number, required: true },
  // 钩子记录回调：把指令生命周期事件回传给演示页面
  onLog: { type: Function, required: true },
})
</script>

<style lang="less" scoped>
.lifecycle-target {
  padding: 16px 18px;
  background: linear-gradient(135deg, #f8fbff, #f5fdf8);
  border: 1px solid #bfdbfe;
  border-radius: @radius-md;
}

.target-head {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.target-directive,
.target-version {
  padding: 2px 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  border-radius: 999px;
}

.target-directive {
  color: #1d4ed8;
  background: #eff6ff;
}

.target-version {
  color: #0f766e;
  background: #ecfdf5;
}

.target-content {
  margin: 12px 0 8px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.target-tip {
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  color: @color-text-secondary;
}
</style>
