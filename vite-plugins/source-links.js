import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'

const VIRTUAL_MODULE_ID = 'virtual:page-sources'
const RESOLVED_VIRTUAL_MODULE_ID = '\0' + VIRTUAL_MODULE_ID

const EDITOR_CONFIG_FILE = 'editor.config.json'
const OPEN_EDITOR_PATH = '/__open-editor'
const MAX_BODY_BYTES = 4 * 1024

const DEFAULT_EDITOR_CONFIG = {
  default: 'vscode',
  editors: {
    vscode: { label: 'VS Code', command: 'code', args: ['-r', '-g', '{file}:{line}:{column}'] },
    cursor: { label: 'Cursor', command: 'cursor', args: ['-r', '-g', '{file}:{line}:{column}'] },
    webstorm: {
      label: 'WebStorm',
      command: 'webstorm',
      args: ['--line', '{line}', '--column', '{column}', '{file}'],
    },
    idea: {
      label: 'IntelliJ IDEA',
      command: 'idea',
      args: ['--line', '{line}', '--column', '{column}', '{file}'],
    },
    sublime: { label: 'Sublime Text', command: 'subl', args: ['{file}:{line}:{column}'] },
  },
}

const SCRIPT_RE = /<script\b[^>]*>([\s\S]*?)<\/script>/g
const IMPORT_RE = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g
const STATIC_IMPORT_RE = /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+)['"]/g
const ROUTE_PATH_RE = /path:\s*['"]([^'"]+)['"]/g
const DYNAMIC_COMPONENT_RE = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/
const NAMED_COMPONENT_RE = /component:\s*([A-Za-z_$][\w$]*)/

function toPosix(file) {
  return file.replace(/\\/g, '/')
}

/** 去掉脚本注释，避免注释里的示例 import 被误识别为真实依赖 */
function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

function listVueFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) listVueFiles(full, result)
    else if (entry.name.endsWith('.vue')) result.push(full)
  }
  return result
}

/**
 * 把 import 说明符解析为项目内的 .vue 绝对路径（统一使用 / 分隔）。
 * 仅处理 @/ 别名、/src/ 绝对路径和相对路径；第三方包与其它资源返回 null。
 */
function resolveSpecifier(specifier, fromFile, root, srcRoot) {
  let candidate = null
  if (specifier.startsWith('@/')) candidate = path.resolve(srcRoot, specifier.slice(2))
  else if (specifier.startsWith('/src/')) candidate = path.resolve(root, specifier.slice(1))
  else if (specifier.startsWith('.')) candidate = path.resolve(path.dirname(fromFile), specifier)
  else return null

  if (!candidate.endsWith('.vue')) {
    if (fs.existsSync(`${candidate}.vue`)) candidate = `${candidate}.vue`
    else return null
  }

  candidate = path.resolve(candidate)
  const posixCandidate = toPosix(candidate)
  if (!posixCandidate.startsWith(`${toPosix(srcRoot)}/`)) return null
  if (!fs.existsSync(candidate)) return null
  return posixCandidate
}

/** 解析 router/index.js：生成「路由 path → 页面 .vue 文件」映射 */
function collectRouteMap(root, srcRoot) {
  const routerFile = path.resolve(srcRoot, 'router', 'index.js')
  if (!fs.existsSync(routerFile)) return {}

  const source = stripComments(fs.readFileSync(routerFile, 'utf8'))

  // 静态导入（如首页 HomeView）建立「标识符 → 文件」映射
  const staticImports = new Map()
  for (const match of source.matchAll(STATIC_IMPORT_RE)) {
    const resolved = resolveSpecifier(match[2], routerFile, root, srcRoot)
    if (resolved) staticImports.set(match[1], resolved)
  }

  const routeMap = {}
  const pathMatches = [...source.matchAll(ROUTE_PATH_RE)]
  pathMatches.forEach((match, index) => {
    const start = match.index
    const end = index + 1 < pathMatches.length ? pathMatches[index + 1].index : source.length
    const chunk = source.slice(start, end)
    const dynamic = chunk.match(DYNAMIC_COMPONENT_RE)
    const named = chunk.match(NAMED_COMPONENT_RE)

    let resolved = null
    if (dynamic) resolved = resolveSpecifier(dynamic[1], routerFile, root, srcRoot)
    else if (named) resolved = staticImports.get(named[1]) ?? null
    if (resolved) routeMap[match[1]] = resolved
  })
  return routeMap
}

function normalizeEditors(input) {
  const editors = {}
  if (!input || typeof input !== 'object') return editors
  for (const [key, value] of Object.entries(input)) {
    if (!key || !value || typeof value !== 'object') continue
    const command = typeof value.command === 'string' ? value.command.trim() : ''
    if (!command) continue
    const args = Array.isArray(value.args) ? value.args.filter((arg) => typeof arg === 'string') : []
    editors[key] = {
      label: typeof value.label === 'string' && value.label.trim() ? value.label.trim() : key,
      command,
      args,
    }
  }
  return editors
}

function cloneDefaultEditors() {
  return Object.fromEntries(
    Object.entries(DEFAULT_EDITOR_CONFIG.editors).map(([key, value]) => [
      key,
      { ...value, args: [...value.args] },
    ]),
  )
}

/** 读取项目根的 editor.config.json；不存在或无效时回退内置常用编辑器 */
export function loadEditorConfig(root) {
  try {
    const configPath = path.resolve(root, EDITOR_CONFIG_FILE)
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'))
      const editors = normalizeEditors(parsed?.editors)
      if (Object.keys(editors).length > 0) {
        const keys = Object.keys(editors)
        const defaultEditor = parsed?.default && editors[parsed.default] ? parsed.default : keys[0]
        return { default: defaultEditor, editors }
      }
    }
  } catch {
    // 配置解析失败时回退默认值，避免开发服务器启动失败
  }
  return { default: DEFAULT_EDITOR_CONFIG.default, editors: cloneDefaultEditors() }
}

function collectSourceInfo(root) {
  const srcRoot = path.resolve(root, 'src')
  const viewsRoot = toPosix(path.resolve(srcRoot, 'views'))
  const pages = {}

  if (fs.existsSync(srcRoot)) {
    for (const file of listVueFiles(srcRoot)) {
      const source = fs.readFileSync(file, 'utf8')
      const scripts = [...source.matchAll(SCRIPT_RE)].map((match) => match[1]).join('\n')
      const code = stripComments(scripts)

      const deps = new Set()
      for (const match of code.matchAll(IMPORT_RE)) {
        const resolved = resolveSpecifier(match[1], file, root, srcRoot)
        if (resolved) deps.add(resolved)
      }

      const pageFile = toPosix(path.resolve(file))
      if (pageFile.startsWith(`${viewsRoot}/`)) {
        pages[pageFile] = [...deps].sort()
      }
    }
  }

  const editorConfig = loadEditorConfig(root)

  return {
    pages,
    routeMap: collectRouteMap(root, srcRoot),
    root: toPosix(path.resolve(root)),
    editors: Object.entries(editorConfig.editors).map(([key, editor]) => ({
      key,
      label: editor.label,
    })),
    defaultEditor: editorConfig.default,
  }
}

function isLoopbackAddress(address) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1'
}

function isSameOrigin(req) {
  const origin = req.headers?.origin
  if (!origin) return true
  try {
    return new URL(origin).host === req.headers?.host
  } catch {
    return false
  }
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req, maxBytes) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) return { error: 'payload too large' }
    chunks.push(chunk)
  }
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  } catch {
    return { error: 'invalid json' }
  }
}

/** 仅允许打开项目 src 目录内真实存在的文件，防止目录穿越与符号链接越界 */
function resolveTargetFile(root, file) {
  if (typeof file !== 'string' || !file.trim()) return null
  const srcRoot = path.resolve(root, 'src')
  const resolved = path.resolve(root, file)
  try {
    const srcReal = fs.realpathSync(srcRoot)
    const resolvedReal = fs.realpathSync(resolved)
    if (!toPosix(resolvedReal).startsWith(`${toPosix(srcReal)}/`)) return null
    if (!fs.statSync(resolvedReal).isFile()) return null
    return resolvedReal
  } catch {
    return null
  }
}

function buildEditorArgs(args, { file, line, column }) {
  return args.map((arg) =>
    arg
      .replace(/\{file\}/g, () => file)
      .replace(/\{line\}/g, () => String(line))
      .replace(/\{column\}/g, () => String(column)),
  )
}

function isExecutableFile(file) {
  try {
    if (!fs.statSync(file).isFile()) return false
    fs.accessSync(file, fs.constants.X_OK)
    return true
  } catch {
    return false
  }
}

function findInPath(command, pathEnv) {
  if (command.includes('/') || command.includes('\\')) {
    return isExecutableFile(command) ? command : null
  }
  const dirs = String(pathEnv || '')
    .split(path.delimiter)
    .filter(Boolean)
  for (const dir of dirs) {
    const candidate = path.join(dir, command)
    if (isExecutableFile(candidate)) return candidate
  }
  return null
}

/** macOS 应用内自带 CLI 的常见路径（用于 code / cursor 等未加入 PATH 的终端） */
function macAppCandidates(command) {
  const base = path.basename(command)
  const relativePaths = {
    code: [
      'Visual Studio Code.app/Contents/Resources/app/bin/code',
      'Visual Studio Code - Insiders.app/Contents/Resources/app/bin/code',
    ],
    cursor: ['Cursor.app/Contents/Resources/app/bin/cursor'],
    webstorm: ['WebStorm.app/Contents/MacOS/webstorm'],
    idea: [
      'IntelliJ IDEA.app/Contents/MacOS/idea',
      'IntelliJ IDEA CE.app/Contents/MacOS/idea',
    ],
    subl: ['Sublime Text.app/Contents/SharedSupport/bin/subl'],
  }[base]
  if (!relativePaths) return []
  const prefixes = ['/Applications', path.join(os.homedir(), 'Applications')]
  return prefixes.flatMap((prefix) => relativePaths.map((rel) => path.join(prefix, rel)))
}

/**
 * 解析编辑器可执行文件：
 * 1) 先在 PATH 中查找；
 * 2) 纯命令名在 macOS 上找不到时，回退到应用包内自带 CLI（如 VS Code 的 bin/code），
 *    无需手动执行 "Install 'code' command in PATH"。
 */
export function resolveEditorCommand(command, options = {}) {
  const {
    pathEnv = process.env.PATH || '',
    platform = process.platform,
    candidates,
  } = options
  const trimmed = typeof command === 'string' ? command.trim() : ''
  if (!trimmed) return trimmed

  const inPath = findInPath(trimmed, pathEnv)
  if (inPath) return inPath

  if (platform === 'darwin' && !trimmed.includes('/') && !trimmed.includes('\\')) {
    const list = candidates ?? macAppCandidates(trimmed)
    for (const candidate of list) {
      if (isExecutableFile(candidate)) return candidate
    }
  }
  return trimmed
}

/**
 * 创建本地打开编辑器端点处理器（仅本地开发服务器使用）：
 * - 仅接受来自 loopback 的同源 POST JSON 请求；
 * - file 必须位于项目 src 目录内，editor 必须是 editor.config.json 中配置的 key；
 * - 使用 spawn 参数数组启动命令（shell: false），避免命令注入。
 */
export function createOpenEditorHandler({ root, spawnImpl = spawn }) {
  return async function handleOpenEditor(req, res, next) {
    let pathname = ''
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname
    } catch {
      pathname = ''
    }
    if (pathname !== OPEN_EDITOR_PATH) {
      if (typeof next === 'function') {
        next()
        return
      }
      sendJson(res, 404, { ok: false, error: 'not found' })
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: 'method not allowed' })
      return
    }
    if (!isLoopbackAddress(req.socket?.remoteAddress)) {
      sendJson(res, 403, { ok: false, error: 'only loopback requests are allowed' })
      return
    }
    if (!isSameOrigin(req)) {
      sendJson(res, 403, { ok: false, error: 'cross-origin request rejected' })
      return
    }
    const contentType = String(req.headers?.['content-type'] || '')
    if (!contentType.includes('application/json')) {
      sendJson(res, 415, { ok: false, error: 'content-type must be application/json' })
      return
    }

    const { body, error } = await readJsonBody(req, MAX_BODY_BYTES)
    if (error) {
      sendJson(res, error === 'payload too large' ? 413 : 400, {
        ok: false,
        error: error === 'payload too large' ? 'request body too large' : 'invalid json body',
      })
      return
    }
    if (!body || typeof body !== 'object') {
      sendJson(res, 400, { ok: false, error: 'invalid body' })
      return
    }

    const file = resolveTargetFile(root, body.file)
    if (!file) {
      sendJson(res, 400, { ok: false, error: 'file must be an existing file inside project src/' })
      return
    }

    const config = loadEditorConfig(root)
    const editorKey = typeof body.editor === 'string' ? body.editor : config.default
    const editor = Object.prototype.hasOwnProperty.call(config.editors, editorKey)
      ? config.editors[editorKey]
      : null
    if (!editor) {
      sendJson(res, 400, {
        ok: false,
        error: `unknown editor "${editorKey}"`,
        editors: Object.keys(config.editors),
      })
      return
    }

    const line = Number.isInteger(body.line) && body.line > 0 ? body.line : 1
    const column = Number.isInteger(body.column) && body.column > 0 ? body.column : 1
    const args = buildEditorArgs(editor.args, { file, line, column })
    const resolvedCommand = resolveEditorCommand(editor.command)

    await new Promise((resolve) => {
      let settled = false
      const finish = (statusCode, payload) => {
        if (settled) return
        settled = true
        sendJson(res, statusCode, payload)
        resolve()
      }

      let child
      try {
        child = spawnImpl(resolvedCommand, args, {
          cwd: root,
          detached: true,
          stdio: 'ignore',
          shell: false,
        })
      } catch (spawnError) {
        finish(500, { ok: false, error: spawnError?.message || String(spawnError) })
        return
      }
      if (!child || typeof child.once !== 'function') {
        finish(500, { ok: false, error: 'failed to start editor process' })
        return
      }

      child.once('error', (spawnError) => {
        const notFound = spawnError?.code === 'ENOENT'
        finish(notFound ? 404 : 500, {
          ok: false,
          error: notFound
            ? `未找到命令 "${editor.command}"，请确认已安装该编辑器并加入 PATH，或在 ${EDITOR_CONFIG_FILE} 中修改配置`
            : spawnError?.message || String(spawnError),
        })
      })
      child.once('spawn', () => {
        if (typeof child.unref === 'function') child.unref()
        finish(200, { ok: true, editor: editorKey, file: toPosix(file), line, column })
      })
    })
  }
}

/**
 * 开发期源码映射插件：
 * - 扫描 src/views 下每个页面 SFC 的脚本 import，列出其引用的本地 .vue 组件；
 * - 解析 router/index.js 得到路由 path 到页面文件的对应关系；
 * - 解析 editor.config.json（或内置默认）得到可选编辑器列表；
 * - 挂载本地 /__open-editor 端点，用配置的编辑器命令打开文件；
 * - 生产构建时输出空数据，避免打包本机绝对路径。
 */
export function pageSourcesPlugin() {
  let projectRoot = ''
  let isBuild = false

  return {
    name: 'vite-plugin-page-sources',
    configResolved(config) {
      projectRoot = config.root
      isBuild = config.command === 'build'
    },
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_MODULE_ID
      return null
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_MODULE_ID) return null
      const info = isBuild
        ? { pages: {}, routeMap: {}, root: '', editors: [], defaultEditor: '' }
        : collectSourceInfo(projectRoot)
      return `export default ${JSON.stringify(info)}`
    },
    configureServer(server) {
      if (isBuild) return
      server.middlewares.use(createOpenEditorHandler({ root: projectRoot }))
    },
    handleHotUpdate({ file, server }) {
      if (isBuild) return
      const posixFile = toPosix(file)
      if (
        posixFile.endsWith('.vue') ||
        posixFile.endsWith('/router/index.js') ||
        posixFile.endsWith(`/${EDITOR_CONFIG_FILE}`)
      ) {
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_MODULE_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
    },
  }
}
