<template>
  <div class="demo">
    <a-typography-title :level="3">Demo · 事件处理：按键别名（Key Aliases）</a-typography-title>

    <a-typography-paragraph>
      Vue 内置了一批按键修饰符，写在 <code>v-on</code> 上就等价于「判断
      <code>event.key</code> 是否匹配」。下面每个框都会统计自己被按下的次数。
    </a-typography-paragraph>

    <a-card title="① 内置按键别名（共 9 个）" size="small" class="block">
      <a-space direction="vertical" size="middle" class="rows">
        <a-space>
          <a-tag>.enter</a-tag>
          <a-input class="key-input" @keyup.enter="hit('enter')" placeholder="按 Enter" />
          <a-typography-text type="secondary">{{ hits.enter ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.tab</a-tag>
          <a-input
            class="key-input"
            @keydown.tab="hit('tab')"
            placeholder="按 Tab（用 keydown，因为 keyup 时焦点已移走）"
          />
          <a-typography-text type="secondary">{{ hits.tab ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.delete</a-tag>
          <a-input
            class="key-input"
            @keyup.delete="hit('delete')"
            placeholder="按 Delete 或 Backspace"
          />
          <a-typography-text type="secondary">{{ hits.delete ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.esc</a-tag>
          <a-input class="key-input" @keyup.esc="hit('esc')" placeholder="按 Esc" />
          <a-typography-text type="secondary">{{ hits.esc ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.space</a-tag>
          <a-input class="key-input" @keyup.space="hit('space')" placeholder="按 空格" />
          <a-typography-text type="secondary">{{ hits.space ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.up</a-tag>
          <a-input class="key-input" @keyup.up="hit('up')" placeholder="按 ↑" />
          <a-typography-text type="secondary">{{ hits.up ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.down</a-tag>
          <a-input class="key-input" @keyup.down="hit('down')" placeholder="按 ↓" />
          <a-typography-text type="secondary">{{ hits.down ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.left</a-tag>
          <a-input class="key-input" @keyup.left="hit('left')" placeholder="按 ←" />
          <a-typography-text type="secondary">{{ hits.left ?? 0 }} 次</a-typography-text>
        </a-space>

        <a-space>
          <a-tag>.right</a-tag>
          <a-input class="key-input" @keyup.right="hit('right')" placeholder="按 →" />
          <a-typography-text type="secondary">{{ hits.right ?? 0 }} 次</a-typography-text>
        </a-space>
      </a-space>

      <a-alert type="info" show-icon class="tip">
        <template #message>
          注意：<code>.delete</code> 同时匹配 <b>Delete</b> 和 <b>Backspace</b> 两个键；
          <code>.esc</code> 匹配 <code>Escape</code>。
        </template>
      </a-alert>
    </a-card>

    <a-card title="② 系统修饰键：.ctrl / .alt / .shift / .meta" size="small" class="block">
      <a-typography-paragraph>
        点下面的区域获得焦点，然后按住修饰键再按 <b>Enter</b>：
      </a-typography-paragraph>

      <div
        class="pad"
        tabindex="0"
        @keyup.ctrl.enter="hit('ctrlEnter')"
        @keyup.alt.enter="hit('altEnter')"
        @keyup.shift.enter="hit('shiftEnter')"
        @keyup.meta.enter="hit('metaEnter')"
      >
        按住 Ctrl / Alt / Shift / ⌘(Cmd) + Enter
      </div>

      <a-descriptions :column="2" size="small" bordered class="stats">
        <a-descriptions-item label="Ctrl + Enter">{{ hits.ctrlEnter ?? 0 }} 次</a-descriptions-item>
        <a-descriptions-item label="Alt + Enter">{{ hits.altEnter ?? 0 }} 次</a-descriptions-item>
        <a-descriptions-item label="Shift + Enter">{{ hits.shiftEnter ?? 0 }} 次</a-descriptions-item>
        <a-descriptions-item label="⌘(meta) + Enter">
          {{ hits.metaEnter ?? 0 }} 次
        </a-descriptions-item>
      </a-descriptions>

      <a-alert type="info" show-icon class="tip">
        <template #message>
          <code>.meta</code> 在 macOS 上是 <b>⌘ Command</b>，Windows 上是 <b>⊞ Win</b>。
          系统修饰键也可以单独使用，例如 <code>@click.ctrl</code>（按住 Ctrl 点击）。
        </template>
      </a-alert>
    </a-card>

    <a-card title="③ .exact：只允许「恰好这些修饰键」" size="small" class="block">
      <a-typography-paragraph>
        同一个输入框绑了两个监听：一个 <code>.ctrl.enter</code>，一个
        <code>.ctrl.enter.exact</code>。试对比：
      </a-typography-paragraph>

      <!-- 两个按键监听挂在包裹层，避免 antd Input 的 onKeyup prop 类型校验告警 -->
      <div
        @keyup.ctrl.enter="hit('ctrlEnterLoose')"
        @keyup.ctrl.enter.exact="hit('ctrlEnterExact')"
      >
        <a-input class="wide" placeholder="Ctrl + Enter（可再叠加 Shift 试试）" />
      </div>

      <a-descriptions :column="2" size="small" bordered class="stats">
        <a-descriptions-item label=".ctrl.enter（宽松）">
          {{ hits.ctrlEnterLoose ?? 0 }} 次
        </a-descriptions-item>
        <a-descriptions-item label=".ctrl.enter.exact（精确）">
          {{ hits.ctrlEnterExact ?? 0 }} 次
        </a-descriptions-item>
      </a-descriptions>

      <a-alert type="info" show-icon class="tip">
        <template #message>
          只按 Ctrl + Enter 时两者都会触发；再加一个 Shift 变成 Ctrl + Shift + Enter 时，
          只有宽松的那个会触发。<code>.exact</code> 会拒绝任何额外的系统修饰键。
        </template>
      </a-alert>
    </a-card>

    <a-card title="④ 事件检查器：别名背后就是 event.key" size="small" class="block">
      <a-typography-paragraph>
        点下面区域获得焦点，随便按键，看看浏览器给出的原始信息：
      </a-typography-paragraph>

      <div class="pad" tabindex="0" @keydown="onInspect">在这里按任意键</div>

      <a-descriptions :column="1" size="small" bordered>
        <a-descriptions-item label="event.key">
          <code>{{ info.key || '—' }}</code>
        </a-descriptions-item>
        <a-descriptions-item label="event.code">
          <code>{{ info.code || '—' }}</code>
        </a-descriptions-item>
        <a-descriptions-item label="系统修饰键">
          ctrl={{ info.ctrl }} / alt={{ info.alt }} / shift={{ info.shift }} / meta={{ info.meta }}
        </a-descriptions-item>
      </a-descriptions>

      <a-alert type="info" show-icon class="tip">
        <template #message>
          对照上表就能看出别名规则：<code>.enter</code> → <code>key === 'Enter'</code>，
          <code>.space</code> → <code>key === ' '</code>，<code>.esc</code> → <code>key === 'Escape'</code>，
          方向键 → <code>ArrowUp</code> / <code>ArrowDown</code> / <code>ArrowLeft</code> /
          <code>ArrowRight</code>。
        </template>
      </a-alert>
    </a-card>

    <a-card title="小结" size="small" class="block">
      <a-space direction="vertical" size="small">
        <a-typography-text>
          · 内置别名：<code>.enter .tab .delete .esc .space .up .down .left .right</code>。
        </a-typography-text>
        <a-typography-text>
          · 系统修饰键：<code>.ctrl .alt .shift .meta</code>，可与按键别名组合。
        </a-typography-text>
        <a-typography-text> · <code>.exact</code> 用于要求「不多不少」的修饰键组合。 </a-typography-text>
        <a-typography-text>
          · 需要监听 Tab 时用 <code>keydown</code>，因为 <code>keyup</code> 时焦点已经切走。
        </a-typography-text>
        <a-typography-text>
          · 别名之外的键可直接写 kebab-case，如 <code>@keyup.page-down</code>。
        </a-typography-text>
      </a-space>
    </a-card>
  </div>
</template>

<script setup>
import { reactive } from 'vue'

// 记录每个演示点被触发的次数
const hits = reactive({})

function hit(name) {
  hits[name] = (hits[name] ?? 0) + 1
}

// 事件检查器
const info = reactive({
  key: '',
  code: '',
  ctrl: false,
  alt: false,
  shift: false,
  meta: false,
})

function onInspect(e) {
  info.key = e.key
  info.code = e.code
  info.ctrl = e.ctrlKey
  info.alt = e.altKey
  info.shift = e.shiftKey
  info.meta = e.metaKey
}
</script>

<style lang="less" scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}
.block {
  margin-bottom: 16px;
}
.key-input {
  width: 320px;
}
.pad {
  padding: 12px;
  text-align: center;
}
.stats {
  margin: 12px 0;
}
.tip {
  margin: 12px 0;
}
.wide {
  margin-bottom: 12px;
}
code {
  background: @color-bg-muted;
  padding: 1px 4px;
  border-radius: @radius-sm;
}
</style>
