<template>
  <article class="demo-card" :data-demo="name">
    <header class="demo-head">
      <span class="demo-index">{{ index }}</span>
      <div class="demo-head-main">
        <h2 class="demo-title">{{ title }}</h2>
        <p class="demo-tagline">
          <code class="inline-code">{{ tag }}</code>
        </p>
      </div>
      <span class="chip" :class="hydrated ? 'chip--done' : 'chip--pending'">
        {{ hydrated ? '已水合' : '未水合' }}
      </span>
    </header>

    <p class="demo-scenario"><strong>适用场景：</strong>{{ scenario }}</p>

    <div class="status-row">
      <span class="status-item">触发时间：{{ hydratedAt || '—' }}</span>
      <span class="status-item">状态：{{ note || '等待触发条件' }}</span>
      <slot name="status" />
    </div>

    <div v-if="$slots.controls" class="controls">
      <slot name="controls" />
    </div>

    <div class="stage">
      <slot />
    </div>

    <details class="code-block">
      <summary>策略配置代码</summary>
      <pre>{{ code }}</pre>
    </details>

    <ul class="notes">
      <li v-for="item in notes" :key="item">{{ item }}</li>
    </ul>
  </article>
</template>

<script setup>
defineProps({
  name: { type: String, required: true },
  index: { type: String, required: true },
  title: { type: String, required: true },
  tag: { type: String, required: true },
  scenario: { type: String, required: true },
  notes: { type: Array, default: () => [] },
  code: { type: String, default: '' },
  hydrated: { type: Boolean, default: false },
  hydratedAt: { type: String, default: '' },
  note: { type: String, default: '' },
})
</script>
