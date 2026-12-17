<template>
  <div class="demo">
    <h2>Demo · 事件处理：按键别名（Key Aliases）</h2>

    <p class="lead">
      Vue 内置了一批按键修饰符，写在 <code>v-on</code> 上就等价于「判断
      <code>event.key</code> 是否匹配」。下面每个框都会统计自己被按下的次数。
    </p>

    <section class="block">
      <h3>① 内置按键别名（共 9 个）</h3>

      <div class="rows">
        <div class="row">
          <code class="tag">.enter</code>
          <input @keyup.enter="hit('enter')" placeholder="按 Enter" />
          <span class="count">{{ hits.enter ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.tab</code>
          <input @keydown.tab="hit('tab')" placeholder="按 Tab（用 keydown，因为 keyup 时焦点已移走）" />
          <span class="count">{{ hits.tab ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.delete</code>
          <input @keyup.delete="hit('delete')" placeholder="按 Delete 或 Backspace" />
          <span class="count">{{ hits.delete ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.esc</code>
          <input @keyup.esc="hit('esc')" placeholder="按 Esc" />
          <span class="count">{{ hits.esc ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.space</code>
          <input @keyup.space="hit('space')" placeholder="按 空格" />
          <span class="count">{{ hits.space ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.up</code>
          <input @keyup.up="hit('up')" placeholder="按 ↑" />
          <span class="count">{{ hits.up ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.down</code>
          <input @keyup.down="hit('down')" placeholder="按 ↓" />
          <span class="count">{{ hits.down ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.left</code>
          <input @keyup.left="hit('left')" placeholder="按 ←" />
          <span class="count">{{ hits.left ?? 0 }} 次</span>
        </div>

        <div class="row">
          <code class="tag">.right</code>
          <input @keyup.right="hit('right')" placeholder="按 →" />
          <span class="count">{{ hits.right ?? 0 }} 次</span>
        </div>
      </div>

      <p class="tip">
        注意：<code>.delete</code> 同时匹配 <b>Delete</b> 和 <b>Backspace</b> 两个键；
        <code>.esc</code> 匹配 <code>Escape</code>。
      </p>
    </section>

    <section class="block">
      <h3>② 系统修饰键：.ctrl / .alt / .shift / .meta</h3>
      <p>点下面的区域获得焦点，然后按住修饰键再按 <b>Enter</b>：</p>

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

      <ul class="stats">
        <li>Ctrl + Enter：<b>{{ hits.ctrlEnter ?? 0 }}</b> 次</li>
        <li>Alt + Enter：<b>{{ hits.altEnter ?? 0 }}</b> 次</li>
        <li>Shift + Enter：<b>{{ hits.shiftEnter ?? 0 }}</b> 次</li>
        <li>⌘(meta) + Enter：<b>{{ hits.metaEnter ?? 0 }}</b> 次</li>
      </ul>

      <p class="tip">
        <code>.meta</code> 在 macOS 上是 <b>⌘ Command</b>，Windows 上是 <b>⊞ Win</b>。
        系统修饰键也可以单独使用，例如 <code>@click.ctrl</code>（按住 Ctrl 点击）。
      </p>
    </section>

    <section class="block">
      <h3>③ .exact：只允许「恰好这些修饰键」</h3>
      <p>
        同一个输入框绑了两个监听：一个 <code>.ctrl.enter</code>，一个
        <code>.ctrl.enter.exact</code>。试对比：
      </p>

      <input
        class="wide"
        @keyup.ctrl.enter="hit('ctrlEnterLoose')"
        @keyup.ctrl.enter.exact="hit('ctrlEnterExact')"
        placeholder="Ctrl + Enter（可再叠加 Shift 试试）"
      />

      <ul class="stats">
        <li><code>.ctrl.enter</code>（宽松）：<b>{{ hits.ctrlEnterLoose ?? 0 }}</b> 次</li>
        <li><code>.ctrl.enter.exact</code>（精确）：<b>{{ hits.ctrlEnterExact ?? 0 }}</b> 次</li>
      </ul>

      <p class="tip">
        只按 Ctrl + Enter 时两者都会触发；再加一个 Shift 变成 Ctrl + Shift + Enter 时，
        只有宽松的那个会触发。<code>.exact</code> 会拒绝任何额外的系统修饰键。
      </p>
    </section>

    <section class="block">
      <h3>④ 事件检查器：别名背后就是 event.key</h3>
      <p>点下面区域获得焦点，随便按键，看看浏览器给出的原始信息：</p>

      <div class="pad" tabindex="0" @keydown="onInspect">在这里按任意键</div>

      <table class="table">
        <tbody>
          <tr>
            <td>event.key</td>
            <td><code>{{ info.key || '—' }}</code></td>
          </tr>
          <tr>
            <td>event.code</td>
            <td><code>{{ info.code || '—' }}</code></td>
          </tr>
          <tr>
            <td>系统修饰键</td>
            <td>
              ctrl={{ info.ctrl }} / alt={{ info.alt }} / shift={{ info.shift }} / meta={{ info.meta }}
            </td>
          </tr>
        </tbody>
      </table>

      <p class="tip">
        对照上表就能看出别名规则：<code>.enter</code> → <code>key === 'Enter'</code>，
        <code>.space</code> → <code>key === ' '</code>，<code>.esc</code> → <code>key === 'Escape'</code>，
        方向键 → <code>ArrowUp</code> / <code>ArrowDown</code> / <code>ArrowLeft</code> / <code>ArrowRight</code>。
      </p>
    </section>

    <section class="block">
      <h3>小结</h3>
      <ul class="summary">
        <li>内置别名：<code>.enter .tab .delete .esc .space .up .down .left .right</code>。</li>
        <li>系统修饰键：<code>.ctrl .alt .shift .meta</code>，可与按键别名组合。</li>
        <li><code>.exact</code> 用于要求「不多不少」的修饰键组合。</li>
        <li>需要监听 Tab 时用 <code>keydown</code>，因为 <code>keyup</code> 时焦点已经切走。</li>
        <li>别名之外的键可直接写 kebab-case，如 <code>@keyup.page-down</code>。</li>
      </ul>
    </section>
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

<style scoped>
.demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
  line-height: 1.8;
}
.demo h2 {
  margin: 0 0 12px;
}
.demo .lead {
  color: #333;
}
.demo .block {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}
.demo h3 {
  margin: 0 0 12px;
}
.demo .rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.demo .row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.demo .tag {
  width: 76px;
  flex: none;
  text-align: center;
  background: #eaf7ee;
  color: #1d7a46;
  border-radius: 4px;
  padding: 2px 0;
  font-size: 13px;
}
.demo .row input {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
.demo .row .count {
  width: 52px;
  flex: none;
  text-align: right;
  font-size: 13px;
  color: #666;
}
.demo .pad {
  border: 1px dashed #bbb;
  border-radius: 6px;
  padding: 20px;
  text-align: center;
  color: #666;
  user-select: none;
  margin-bottom: 12px;
}
.demo .pad:focus {
  outline: 2px solid #42b883;
  outline-offset: 1px;
}
.demo .stats {
  margin: 0 0 8px;
  padding-left: 20px;
  font-size: 14px;
}
.demo .wide {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  margin-bottom: 12px;
}
.demo .table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.demo .table td {
  border-bottom: 1px solid #f0f0f0;
  padding: 6px 8px;
}
.demo .table td:first-child {
  width: 120px;
  color: #666;
}
.demo .tip {
  background: #fff8e6;
  border: 1px solid #ffe0a0;
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 13px;
}
.demo .summary {
  margin: 0;
  padding-left: 20px;
}
.demo code {
  background: #f5f5f5;
  padding: 1px 4px;
  border-radius: 3px;
}
</style>
