import { describe, it, expect } from 'vitest'
import { Readable } from 'node:stream'
import { EventEmitter } from 'node:events'
import path from 'node:path'
import process from 'node:process'
import { createOpenEditorHandler, resolveEditorCommand } from '../../vite-plugins/source-links.js'

const root = process.cwd()
const targetFile = path.resolve(root, 'src/views/component-demos/PropDefaultsView.vue')
const posixTarget = targetFile.replace(/\\/g, '/')

function createRequest(body, options = {}) {
  const {
    method = 'POST',
    url = '/__open-editor',
    headers = {},
    remoteAddress = '127.0.0.1',
  } = options
  const req = new Readable({ read() {} })
  req.method = method
  req.url = url
  req.headers = {
    host: '127.0.0.1:5173',
    'content-type': 'application/json',
    ...headers,
  }
  req.socket = { remoteAddress }
  if (body !== undefined) {
    req.push(typeof body === 'string' ? body : JSON.stringify(body))
  }
  req.push(null)
  return req
}

function createResponse() {
  let resolveDone
  const done = new Promise((resolve) => {
    resolveDone = resolve
  })
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(key, value) {
      this.headers[key.toLowerCase()] = value
    },
    end(chunk) {
      this.body = chunk
      resolveDone({ statusCode: this.statusCode, headers: this.headers, body: this.body })
    },
  }
  res.wait = () => done
  return res
}

async function callHandler(handler, body, options) {
  const req = createRequest(body, options)
  const res = createResponse()
  await handler(req, res)
  return res.wait()
}

function createMockSpawn({ mode = 'spawn' } = {}) {
  const calls = []
  const spawnImpl = (command, args, options) => {
    calls.push({ command, args, options })
    const child = new EventEmitter()
    child.unref = () => {}
    if (mode === 'error') {
      const error = new Error('spawn ENOENT')
      error.code = 'ENOENT'
      process.nextTick(() => child.emit('error', error))
    } else {
      process.nextTick(() => child.emit('spawn'))
    }
    return child
  }
  return { spawnImpl, calls }
}

describe('本地打开编辑器端点 /__open-editor', () => {
  it('按配置的命令启动编辑器，并替换 {file} / {line} / {column}', async () => {
    const { spawnImpl, calls } = createMockSpawn()
    const handler = createOpenEditorHandler({ root, spawnImpl })

    const res = await callHandler(handler, {
      file: targetFile,
      editor: 'vscode',
      line: 3,
      column: 2,
    })

    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body)).toMatchObject({
      ok: true,
      editor: 'vscode',
      line: 3,
      column: 2,
    })
    expect(calls).toHaveLength(1)
    expect(calls[0].command).toBe(resolveEditorCommand('code'))
    expect(calls[0].args).toEqual(['-r', '-g', `${posixTarget}:3:2`])
    expect(calls[0].options.shell).toBe(false)
  })

  it('支持 editor.config.json 中配置的任意编辑器', async () => {
    const { spawnImpl, calls } = createMockSpawn()
    const handler = createOpenEditorHandler({ root, spawnImpl })

    const res = await callHandler(handler, { file: targetFile, editor: 'sublime' })

    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body)).toMatchObject({ ok: true, editor: 'sublime' })
    expect(calls[0].command).toBe(resolveEditorCommand('subl'))
    expect(calls[0].args).toEqual([`${posixTarget}:1:1`])
  })

  it('拒绝非 POST 请求（405）', async () => {
    const handler = createOpenEditorHandler({ root, spawnImpl: createMockSpawn().spawnImpl })
    const res = await callHandler(handler, {}, { method: 'GET' })
    expect(res.statusCode).toBe(405)
  })

  it('拒绝非回环地址请求（403）', async () => {
    const handler = createOpenEditorHandler({ root, spawnImpl: createMockSpawn().spawnImpl })
    const res = await callHandler(
      handler,
      { file: targetFile, editor: 'vscode' },
      { remoteAddress: '10.0.0.2' },
    )
    expect(res.statusCode).toBe(403)
  })

  it('拒绝跨域 Origin 请求（403）', async () => {
    const handler = createOpenEditorHandler({ root, spawnImpl: createMockSpawn().spawnImpl })
    const res = await callHandler(
      handler,
      { file: targetFile, editor: 'vscode' },
      { headers: { origin: 'http://evil.example' } },
    )
    expect(res.statusCode).toBe(403)
  })

  it('要求 application/json 请求体（415），并拒绝非法 JSON（400）', async () => {
    const handler = createOpenEditorHandler({ root, spawnImpl: createMockSpawn().spawnImpl })

    const wrongType = await callHandler(
      handler,
      { file: targetFile, editor: 'vscode' },
      { headers: { 'content-type': 'text/plain' } },
    )
    expect(wrongType.statusCode).toBe(415)

    const invalidJson = await callHandler(handler, 'not-json')
    expect(invalidJson.statusCode).toBe(400)
  })

  it('仅允许打开项目 src 目录内存在的文件（400）', async () => {
    const handler = createOpenEditorHandler({ root, spawnImpl: createMockSpawn().spawnImpl })

    const outsideRoot = await callHandler(handler, {
      file: path.resolve(root, 'package.json'),
      editor: 'vscode',
    })
    expect(outsideRoot.statusCode).toBe(400)

    const systemFile = await callHandler(handler, { file: '/etc/passwd', editor: 'vscode' })
    expect(systemFile.statusCode).toBe(400)
  })

  it('拒绝未知编辑器 key（400）', async () => {
    const handler = createOpenEditorHandler({ root, spawnImpl: createMockSpawn().spawnImpl })
    const res = await callHandler(handler, { file: targetFile, editor: 'unknown-editor' })
    expect(res.statusCode).toBe(400)
    expect(JSON.parse(res.body).error).toContain('unknown editor')
  })

  it('编辑器命令不存在时返回 404 与可读提示', async () => {
    const { spawnImpl } = createMockSpawn({ mode: 'error' })
    const handler = createOpenEditorHandler({ root, spawnImpl })

    const res = await callHandler(handler, { file: targetFile, editor: 'vscode' })
    expect(res.statusCode).toBe(404)
    expect(JSON.parse(res.body).error).toContain('未找到命令 "code"')
  })
})

describe('resolveEditorCommand 命令解析', () => {
  it('优先在 PATH 目录中查找可执行文件', () => {
    const dir = path.dirname(process.execPath)
    const name = path.basename(process.execPath)
    expect(resolveEditorCommand(name, { pathEnv: dir })).toBe(process.execPath)
  })

  it('PATH 未命中时在 macOS 回退到候选应用内 CLI', () => {
    expect(
      resolveEditorCommand('my-editor', {
        pathEnv: '',
        platform: 'darwin',
        candidates: [process.execPath],
      }),
    ).toBe(process.execPath)
  })

  it('非 macOS 不回退候选路径，找不到时保持原命令', () => {
    expect(
      resolveEditorCommand('my-editor', {
        pathEnv: '',
        platform: 'linux',
        candidates: [process.execPath],
      }),
    ).toBe('my-editor')
  })
})
