<template>
  <div v-if="isDev" class="source-links">
    <a-card size="small" title="源码文件（点击用编辑器打开）" class="source-card">
      <template #extra>
        <a-select
          v-model:value="selectedEditor"
          size="small"
          class="source-editor-select"
          :dropdown-match-select-width="false"
          @change="rememberEditor"
        >
          <a-select-option v-for="editor in editors" :key="editor.key" :value="editor.key">
            {{ editor.label }}
          </a-select-option>
        </a-select>
      </template>

      <a-list v-if="rows.length" size="small" :data-source="rows" class="source-list">
        <template #renderItem="{ item }">
          <a-list-item>
            <div class="source-row">
              <a-tag :color="item.kind === 'page' ? 'blue' : 'default'" class="source-kind">
                {{ item.kind === 'page' ? '当前页面' : '引用组件' }}
              </a-tag>
              <a
                :href="fileUrl(item.file)"
                class="source-file"
                :title="item.file"
                @click.prevent="openFile(item)"
              >
                {{ item.relative }}
              </a>
              <a-button size="small" type="text" class="source-copy" @click="copyPath(item)">
                {{ copiedFile === item.file ? '已复制' : '复制' }}
              </a-button>
            </div>
          </a-list-item>
        </template>
      </a-list>

      <a-typography-text v-else type="secondary" class="source-tip">
        当前页面暂无源码映射（仅本地开发模式可用）
      </a-typography-text>

      <a-alert
        v-if="openError"
        class="source-open-error"
        type="warning"
        show-icon
        :message="openError"
      />

      <a-typography-text type="secondary" class="source-tip">
        点击路径将通过本地端点调用所选编辑器命令；命令不可用时自动尝试 URL Scheme，或可用「复制」取路径手动打开。
      </a-typography-text>
    </a-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import sourceInfo from 'virtual:page-sources'

const isDev = import.meta.env.DEV
const route = useRoute()

const STORAGE_KEY = 'vue-app:source-editor'
const OPEN_EDITOR_ENDPOINT = '/__open-editor'

const FALLBACK_EDITORS = [
  { key: 'vscode', label: 'VS Code' },
  { key: 'cursor', label: 'Cursor' },
  { key: 'webstorm', label: 'WebStorm' },
  { key: 'idea', label: 'IntelliJ IDEA' },
]
const FALLBACK_DEFAULT_EDITOR = 'vscode'

function toPosix(file) {
  return file.replace(/\\/g, '/')
}

/** 把绝对路径编码成编辑器 URL scheme 可接受的路径（保留盘符与开头的 /） */
function encodePath(file) {
  return toPosix(file)
    .split('/')
    .map((segment, index) =>
      index === 0 && /^[A-Za-z]:$/.test(segment) ? segment : encodeURIComponent(segment),
    )
    .join('/')
}

/** vscode / cursor 的 file/ 后直接跟完整路径，去掉 POSIX 开头的 / 避免出现 file//Users */
function fileUrlPath(file) {
  const encoded = encodePath(file)
  return encoded.startsWith('/') ? encoded.slice(1) : encoded
}

// 内置编辑器的 URL Scheme：仅作为本地命令不可用时的回退（也可用于链接预览）
const URL_SCHEMES = {
  vscode: (file) => `vscode://file/${fileUrlPath(file)}:1:1`,
  cursor: (file) => `cursor://file/${fileUrlPath(file)}:1:1`,
  webstorm: (file) => `webstorm://open?file=${encodeURIComponent(toPosix(file))}`,
  idea: (file) => `idea://open?file=${encodeURIComponent(toPosix(file))}`,
}

const editors = computed(() => {
  const list = sourceInfo.editors
  return Array.isArray(list) && list.length > 0 ? list : FALLBACK_EDITORS
})

function loadEditor() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && editors.value.some((editor) => editor.key === stored)) return stored
  } catch {
    // 隐私模式等场景无法读取时使用默认编辑器
  }
  const fallback = sourceInfo.defaultEditor
  if (fallback && editors.value.some((editor) => editor.key === fallback)) return fallback
  return editors.value[0]?.key ?? FALLBACK_DEFAULT_EDITOR
}

const selectedEditor = ref(loadEditor())
const copiedFile = ref('')
const openError = ref('')

function rememberEditor(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // 写入失败不影响当前会话内的选择
  }
}

function toRelative(file) {
  const root = toPosix(sourceInfo.root || '')
  const normalized = toPosix(file)
  if (root && normalized.startsWith(`${root}/`)) return normalized.slice(root.length + 1)
  return normalized
}

const currentPage = computed(() => {
  if (!isDev) return ''
  // 优先使用路由表映射；兜底用 @vitejs/plugin-vue 在开发模式注入的 __file
  const byRoute = sourceInfo.routeMap?.[route.path]
  if (byRoute) return toPosix(byRoute)

  const matched = route.matched?.[0]
  const byFile = matched?.components?.default?.__file
  if (typeof byFile === 'string' && toPosix(byFile).endsWith('.vue')) return toPosix(byFile)
  return ''
})

const rows = computed(() => {
  if (!currentPage.value) return []
  const pageFile = currentPage.value
  const deps = sourceInfo.pages?.[pageFile] ?? []
  return [
    { kind: 'page', file: pageFile, relative: toRelative(pageFile) },
    ...deps.map((file) => ({
      kind: 'component',
      file: toPosix(file),
      relative: toRelative(toPosix(file)),
    })),
  ]
})

function schemeFor(editorKey, file) {
  const builder = URL_SCHEMES[editorKey]
  return builder ? builder(file) : ''
}

function fileUrl(file) {
  return schemeFor(selectedEditor.value, file) || undefined
}

async function openFile(item) {
  openError.value = ''
  const fallbackUrl = schemeFor(selectedEditor.value, item.file)

  try {
    const response = await fetch(OPEN_EDITOR_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file: item.file,
        editor: selectedEditor.value,
        line: 1,
        column: 1,
      }),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok && result?.ok) return

    const message = result?.error || `本地编辑器调用失败（HTTP ${response.status}）`
    if (fallbackUrl) {
      openError.value = `${message}，已尝试改用 URL Scheme 打开`
      window.location.href = fallbackUrl
    } else {
      openError.value = message
    }
  } catch {
    if (fallbackUrl) {
      openError.value = '本地端点不可用（请确认通过 vite dev 启动），已尝试改用 URL Scheme 打开'
      window.location.href = fallbackUrl
    } else {
      openError.value = '本地端点不可用，请确认通过 vite dev 启动或复制路径手动打开'
    }
  }
}

async function copyPath(item) {
  let copied = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(item.file)
      copied = true
    }
  } catch {
    copied = false
  }

  if (!copied) {
    try {
      const input = document.createElement('textarea')
      input.value = item.file
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      copied = document.execCommand('copy')
      document.body.removeChild(input)
    } catch {
      copied = false
    }
  }

  copiedFile.value = copied ? item.file : ''
}
</script>

<style lang="less" scoped>
.source-links {
  max-width: 720px;
  padding: 0 24px 24px;
  margin: 0 auto;
}

.source-card {
  margin-top: 8px;
}

.source-list {
  :deep(.ant-list-item) {
    padding: 6px 0;
  }
}

.source-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  width: 100%;
}

.source-kind {
  margin-right: 0;
}

.source-file {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.source-copy {
  flex: 0 0 auto;
}

.source-open-error {
  margin-top: 8px;
}

.source-tip {
  display: block;
  margin-top: 8px;
  font-size: 12px;
}
</style>
