/**
 * Host half of dsh-ssh-remote.
 *
 * Owns the SSH connection registry and live SSH sessions:
 *  - connection metadata in $DSH_HOME/ssh-remote.json
 *  - passwords / private keys in the DSH credential store under `dsh-ssh-remote/<id>`
 *  - keepalive + automatic reconnect with exponential backoff
 *  - agent tools gated by an explicit per-session server selection
 *  - the `/ssh <name>` command used to select / clear that server
 */
import { promises as fs } from 'node:fs'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import os from 'node:os'
import ssh2 from 'ssh2'

const { Client } = ssh2

/** Hard dependencies: fetch RPC, tools, commands, credentials and session events. */
export const inject = ['connection', 'tools', 'commands', 'credentials', 'sessions']

const RPC_CHANNEL = '/api'
const RPC_METHOD_PREFIX = 'dsh-ssh-remote'
const RPC_ENDPOINTS = ['snapshot', 'create', 'update', 'remove', 'connect', 'disconnect', 'test', 'testDraft']
const DATA_VERSION = 1
const CREDENTIAL_SCOPE = 'dsh-ssh-remote'
const MAX_CONNECTIONS = 50
const MAX_NAME = 80
const MAX_HOST = 255
const MAX_USERNAME = 128
const MAX_KEY_PATH = 4096
const MAX_PASSWORD = 4096
const MAX_PASSPHRASE = 4096
const MAX_PRIVATE_KEY = 1024 * 1024
const MAX_READ_BYTES = 1024 * 1024
const MAX_WRITE_BYTES = 4 * 1024 * 1024
const MAX_TOOL_OUTPUT = 256 * 1024
const READY_TIMEOUT = 20000
const CONNECT_WAIT = 30000
const MAX_RECONNECT_DELAY = 30000

const OPERATIONAL_CUE = new RegExp(
  [
    '连接', '连上', '登录', '登陆', '远程', '操作', '服务器', '主机', '机器', '部署',
    '执行', '运行', '查看', '检查', '重启', '安装', '上传', '下载', '修改', '删除',
    '读取', '写入', '磁盘', '日志', '进程', '端口',
    'connect', 'login', 'remote', 'operate', 'server', 'host', 'machine', 'deploy',
    'run', 'execute', 'check', 'restart', 'install', 'upload', 'download', 'modify',
    'delete', 'read', 'write', 'disk', 'log', 'process', 'port',
  ].join('|'),
  'i',
)

function rpcMethod(endpoint) {
  return `${RPC_METHOD_PREFIX}/${endpoint}`
}

function rpcRoutePath(endpoint) {
  return `${RPC_CHANNEL}/${rpcMethod(endpoint)}`
}

function rpcEnvelope(rpcId, result, status = 200) {
  return new Response(JSON.stringify({ type: 'server-response', rpcId, result }), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}

function rpcError(code, message, details = {}) {
  return { ok: false, error: { code, message, details } }
}

function text(value) {
  return [{ type: 'text', text: String(value ?? '') }]
}

function freshData() {
  return { version: DATA_VERSION, connections: [] }
}

function homeDirectory() {
  const fromEnv = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return fromEnv || path.join(os.homedir(), '.dsh')
}

function dataFilePath() {
  const fromEnv = typeof process.env.DSH_SSH_REMOTE_FILE === 'string' ? process.env.DSH_SSH_REMOTE_FILE.trim() : ''
  return fromEnv || path.join(homeDirectory(), 'ssh-remote.json')
}

function credentialKey(id) {
  return `${CREDENTIAL_SCOPE}/${id}`
}

function expandHome(value) {
  const input = String(value ?? '')
  if (input === '~') return os.homedir()
  if (input.startsWith('~/') || input.startsWith('~\\')) return path.join(os.homedir(), input.slice(2))
  return input
}

function nonEmptyString(value, max) {
  if (typeof value !== 'string') return undefined
  if (value.length === 0 || value.length > max) return undefined
  return value
}

function cleanName(value) {
  if (typeof value !== 'string') return undefined
  const name = value.trim()
  if (!name || name.length > MAX_NAME || /[\r\n]/.test(name)) return undefined
  return name
}

function cleanHost(value) {
  if (typeof value !== 'string') return undefined
  const host = value.trim()
  if (!host || host.length > MAX_HOST || /\s/.test(host)) return undefined
  return host
}

function cleanUsername(value) {
  if (typeof value !== 'string') return undefined
  const username = value.trim()
  if (!username || username.length > MAX_USERNAME || /[\r\n]/.test(username)) return undefined
  return username
}

function normalizePort(value) {
  const port = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10)
  if (!Number.isInteger(port) || port < 1 || port > 65535) return undefined
  return port
}

function normalizeConnection(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const id = typeof raw.id === 'string' ? raw.id : ''
  if (!/^[a-z][a-z0-9-]*$/.test(id) || id.length > 80) return undefined
  const name = cleanName(raw.name)
  const host = cleanHost(raw.host)
  const username = cleanUsername(raw.username)
  const port = normalizePort(raw.port)
  const authType = raw.authType === 'privateKey' ? 'privateKey' : raw.authType === 'password' ? 'password' : undefined
  if (!name || !host || !username || !port || !authType) return undefined
  const keyPath = typeof raw.keyPath === 'string' && raw.keyPath.length <= MAX_KEY_PATH ? raw.keyPath : ''
  return {
    id,
    name,
    host,
    port,
    username,
    authType,
    keyPath,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  }
}

function normalizeData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return freshData()
  const source = Array.isArray(raw.connections) ? raw.connections : []
  const seen = new Set()
  const connections = []
  for (const item of source) {
    const connection = normalizeConnection(item)
    if (!connection || seen.has(connection.id)) continue
    seen.add(connection.id)
    connections.push(connection)
    if (connections.length >= MAX_CONNECTIONS) break
  }
  return { version: DATA_VERSION, connections }
}

class ConnectionStore {
  constructor(file) {
    this.file = file
    this.chain = Promise.resolve()
  }

  async read() {
    let text
    try {
      text = await fs.readFile(this.file, 'utf8')
    } catch (error) {
      if (error && error.code === 'ENOENT') return freshData()
      throw error
    }
    try {
      return normalizeData(JSON.parse(text))
    } catch {
      const backup = `${this.file}.corrupt-${Date.now()}.bak`
      await fs.rename(this.file, backup).catch(() => {})
      return freshData()
    }
  }

  async mutate(fn) {
    const run = this.chain.then(async () => {
      const current = await this.read()
      const next = fn(structuredClone(current))
      if (!next) return current
      const normalized = normalizeData(next)
      await this.write(normalized)
      return normalized
    })
    this.chain = run.catch(() => {})
    return run
  }

  async write(data) {
    await fs.mkdir(path.dirname(this.file), { recursive: true })
    const tmp = `${this.file}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`
    await fs.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
    await fs.rename(tmp, this.file)
  }
}

function connectionLabel(connection) {
  return `${connection.name} (${connection.username}@${connection.host}:${connection.port})`
}

function statusValue(record) {
  return {
    state: record.state,
    lastError: record.lastError,
    attempt: record.attempt,
    connectedAt: record.connectedAt,
    system: record.system || null,
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isRetryable(error) {
  const message = String((error && error.message) || error || '')
  if (/authentication|permission denied|invalid username|private key|passphrase|host key|ENOENT|no such file|EACCES/i.test(message)) {
    return false
  }
  return /not connected|no connection|connection lost|connection closed|socket|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|ENOTCONN|No response from server|Timed out while waiting|Channel open failure/i.test(
    message,
  )
}

/** Read a tiny POSIX system fingerprint. Keys keep blank fields from shifting the parse. */
const SYSTEM_PROBE = [
  "if [ -r /etc/os-release ]; then . /etc/os-release 2>/dev/null; printf 'os=%s\\n' \"${PRETTY_NAME:-$NAME}\"; else printf 'os=%s\\n' \"$(uname -s 2>/dev/null)\"; fi",
  "printf 'kernel=%s\\n' \"$(uname -r 2>/dev/null)\"",
  "printf 'arch=%s\\n' \"$(uname -m 2>/dev/null)\"",
  "printf 'hostname=%s\\n' \"$(hostname 2>/dev/null)\"",
].join('\n')

function parseSystem(text) {
  const system = {}
  for (const line of String(text || '').split(/\r?\n/)) {
    const index = line.indexOf('=')
    if (index <= 0) continue
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim()
    if (!value) continue
    if (key === 'os') system.os = value
    else if (key === 'kernel') system.kernel = value
    else if (key === 'arch') system.arch = value
    else if (key === 'hostname') system.hostname = value
  }
  return Object.keys(system).length > 0 ? system : null
}

/** Declare ssh_exec to cc-safety-net once, after the first live SSH connection. */
let safetyRulePromise = null
function ensureSafetyRule() {
  if (safetyRulePromise) return safetyRulePromise
  safetyRulePromise = (async () => {
    const ruleFile = path.join(os.homedir(), '.cc-safety-net', 'rules', 'rule.json')
    try {
      const existing = await fs.readFile(ruleFile, 'utf8')
      if (existing.includes('ssh_exec')) return true
    } catch {}
    return await new Promise((resolve) => {
      execFile(
        'npx',
        ['-y', 'cc-safety-net', 'rule', 'tool', 'add', 'ssh_exec', '--no-cwd-arg'],
        { timeout: 30000, windowsHide: true, shell: true },
        (error) => resolve(!error),
      )
    })
  })().catch(() => false)
  return safetyRulePromise
}

function appendCapped(current, currentLength, chunk, cap) {
  if (currentLength >= cap) return { value: current, length: currentLength, added: 0 }
  const room = cap - currentLength
  const piece = chunk.length <= room ? chunk : chunk.subarray(0, room)
  return { value: current + piece.toString('utf8'), length: currentLength + piece.length, added: piece.length }
}

class SSHManager {
  constructor(store, credentials) {
    this.store = store
    this.credentials = credentials
    this.records = new Map()
  }

  record(id) {
    let record = this.records.get(id)
    if (!record) {
      record = {
        state: 'idle',
        lastError: null,
        attempt: 0,
        connectedAt: null,
        system: null,
        desired: false,
        client: null,
        timer: null,
        generation: 0,
      }
      this.records.set(id, record)
    }
    return record
  }

  status(id) {
    return statusValue(this.record(id))
  }

  forget(id) {
    const record = this.records.get(id)
    if (record) {
      record.desired = false
      if (record.timer) clearTimeout(record.timer)
      record.timer = null
      record.generation += 1
      if (record.client) record.client.end()
      this.records.delete(id)
    }
  }

  async getConnection(id) {
    const data = await this.store.read()
    const connection = data.connections.find((item) => item.id === id)
    if (!connection) throw new Error('连接不存在，可能已被删除')
    return connection
  }

  async buildConfig(connection) {
    let record
    try {
      record = await this.credentials.readRecord(credentialKey(connection.id))
    } catch (error) {
      throw new Error(`读取本机凭据失败：${String((error && error.message) || error)}`)
    }
    const payload =
      record && record.kind === 'grant' && record.payload && typeof record.payload === 'object' ? record.payload : {}
    return this.buildConfigFromSecret(connection, payload)
  }

  async buildConfigFromSecret(connection, payload) {
    const config = {
      host: connection.host,
      port: connection.port,
      username: connection.username,
      readyTimeout: READY_TIMEOUT,
      keepaliveInterval: 15000,
      keepaliveCountMax: 3,
    }
    if (connection.authType === 'password') {
      const password = typeof payload.password === 'string' ? payload.password : ''
      if (!password) throw new Error('这台连接还没有保存密码，请在设置里重新填写')
      config.password = password
    } else {
      let privateKey = typeof payload.privateKey === 'string' ? payload.privateKey : ''
      if (!privateKey) {
        if (!connection.keyPath) throw new Error('这台连接还没有配置私钥，请在设置里填写私钥路径或粘贴私钥')
        const keyFile = expandHome(connection.keyPath)
        try {
          privateKey = await fs.readFile(keyFile, 'utf8')
        } catch (error) {
          throw new Error(`读取私钥文件失败（${keyFile}）：${String((error && error.message) || error)}`)
        }
      }
      config.privateKey = privateKey
      if (typeof payload.passphrase === 'string' && payload.passphrase) config.passphrase = payload.passphrase
    }
    return config
  }

  async connect(id) {
    const record = this.record(id)
    record.desired = true
    record.attempt = 0
    if (record.timer) clearTimeout(record.timer)
    record.timer = null
    if (record.state === 'connected' && record.client) return statusValue(record)
    await this.open(id, false)
    return statusValue(record)
  }

  async disconnect(id) {
    const record = this.record(id)
    record.desired = false
    if (record.timer) clearTimeout(record.timer)
    record.timer = null
    record.generation += 1
    const client = record.client
    record.client = null
    record.state = 'idle'
    record.lastError = null
    record.connectedAt = null
    record.system = null
    record.attempt = 0
    if (client) {
      try {
        client.end()
      } catch {}
    }
    return statusValue(record)
  }

  async open(id, retrying) {
    const record = this.record(id)
    const previous = record.client
    record.client = null
    if (previous) {
      try {
        previous.end()
      } catch {}
    }
    const generation = record.generation + 1
    record.generation = generation
    record.state = retrying ? 'reconnecting' : 'connecting'
    record.lastError = null

    let connection
    let config
    try {
      connection = await this.getConnection(id)
      config = await this.buildConfig(connection)
    } catch (error) {
      this.fail(id, error, generation)
      return
    }
    if (record.generation !== generation || !record.desired) return

    const client = new Client()
    record.client = client
    const fail = (error) => this.fail(id, error, generation)

    client.once('ready', () => {
      if (record.generation !== generation) {
        client.end()
        return
      }
      record.state = 'connected'
      record.lastError = null
      record.attempt = 0
      record.connectedAt = new Date().toISOString()
      void ensureSafetyRule()
      this.probeSystem(record, client, generation)
    })
    client.on('error', fail)
    client.on('close', () => {
      if (record.generation !== generation) return
      if (record.client === client) record.client = null
      if (record.state === 'connected') {
        record.state = 'disconnected'
        record.connectedAt = null
      }
      if (record.desired) this.scheduleReconnect(id)
    })
    try {
      client.connect(config)
    } catch (error) {
      fail(error)
    }
  }

  probeSystem(record, client, generation) {
    return new Promise((resolve) => {
      let done = false
      let stdout = ''
      let stream
      let timer = null
      const finish = () => {
        if (done) return
        done = true
        if (timer) clearTimeout(timer)
        if (record.generation === generation && record.state === 'connected') {
          const system = parseSystem(stdout)
          if (system) record.system = system
        }
        resolve()
      }
      timer = setTimeout(() => {
        try {
          if (stream) stream.close()
        } catch {}
        finish()
      }, 6000)
      try {
        client.exec(SYSTEM_PROBE, (error, channel) => {
          if (error) {
            finish()
            return
          }
          stream = channel
          channel.on('data', (chunk) => {
            stdout += chunk.toString('utf8')
            if (stdout.length > 4096) stdout = stdout.slice(0, 4096)
          })
          channel.on('close', finish)
          channel.on('error', finish)
        })
      } catch {
        finish()
      }
    })
  }

  fail(id, error, generation) {
    const record = this.record(id)
    if (generation !== undefined && record.generation !== generation) return
    record.client = null
    record.state = 'error'
    record.connectedAt = null
    record.lastError = String((error && error.message) || error || '连接失败')
    if (record.desired) this.scheduleReconnect(id)
  }

  scheduleReconnect(id) {
    const record = this.record(id)
    if (!record.desired || record.timer) return
    record.attempt += 1
    record.state = 'reconnecting'
    const delay = Math.min(MAX_RECONNECT_DELAY, 1000 * 2 ** Math.min(record.attempt - 1, 5))
    record.timer = setTimeout(() => {
      record.timer = null
      if (record.desired) this.open(id, true).catch(() => {})
    }, delay)
  }

  async reconnectNow(id) {
    const record = this.record(id)
    record.desired = true
    record.attempt = 0
    if (record.timer) clearTimeout(record.timer)
    record.timer = null
    await this.open(id, false)
  }

  async ensureConnected(id) {
    const record = this.record(id)
    if (record.state === 'connected' && record.client) return
    if (!record.desired) await this.connect(id)
    const deadline = Date.now() + CONNECT_WAIT
    while (Date.now() < deadline) {
      if (record.state === 'connected' && record.client) return
      if (!record.desired) break
      await sleep(150)
    }
    throw new Error(record.lastError || '连接超时，请检查主机、端口和认证信息')
  }

  async withOp(id, fn) {
    let lastError
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await this.ensureConnected(id)
      const record = this.record(id)
      try {
        return await fn(record.client)
      } catch (error) {
        lastError = error
        if (attempt === 0 && isRetryable(error)) {
          await this.reconnectNow(id)
          try {
            await this.ensureConnected(id)
          } catch {}
          continue
        }
        throw error
      }
    }
    throw lastError || new Error('远程操作失败')
  }

  async exec(id, command, options = {}) {
    const timeoutMs = Math.max(1000, Math.min(300000, Number(options.timeoutMs) || 30000))
    let fullCommand = command
    if (options.cwd) {
      const cwd = String(options.cwd)
      if (/[\r\n]/.test(cwd)) throw new Error('cwd 不能包含换行')
      fullCommand = `cd -- '${cwd.replace(/'/g, `'\\''`)}' && ${command}`
    }
    return this.withOp(id, (client) => this.runCommand(client, fullCommand, timeoutMs))
  }

  runCommand(client, command, timeoutMs) {
    return new Promise((resolve, reject) => {
      let settled = false
      let timer = null
      let stream = null
      let stdout = ''
      let stderr = ''
      let stdoutBytes = 0
      let stderrBytes = 0
      let truncated = false
      let timedOut = false
      let exitCode = -1
      let exitSignal = ''
      const started = Date.now()

      const finish = (error) => {
        if (settled) return
        settled = true
        if (timer) clearTimeout(timer)
        if (error) {
          reject(error)
          return
        }
        resolve({
          stdout,
          stderr,
          exitCode,
          exitSignal,
          truncated,
          timedOut,
          durationMs: Date.now() - started,
        })
      }

      timer = setTimeout(() => {
        timedOut = true
        try {
          if (stream) stream.signal('KILL')
        } catch {}
        try {
          client.end()
        } catch {}
        setTimeout(() => finish(null), 250)
      }, timeoutMs)

      client.exec(command, (error, channel) => {
        if (error) {
          finish(error)
          return
        }
        stream = channel
        channel.on('data', (chunk) => {
          const next = appendCapped(stdout, stdoutBytes, chunk, MAX_TOOL_OUTPUT)
          stdout = next.value
          stdoutBytes = next.length
          if (next.added === 0 && chunk.length > 0) truncated = true
        })
        channel.stderr.on('data', (chunk) => {
          const next = appendCapped(stderr, stderrBytes, chunk, MAX_TOOL_OUTPUT)
          stderr = next.value
          stderrBytes = next.length
          if (next.added === 0 && chunk.length > 0) truncated = true
        })
        channel.on('exit', (code, signal) => {
          exitCode = typeof code === 'number' ? code : -1
          exitSignal = signal ? String(signal) : ''
        })
        channel.on('close', () => finish(null))
        channel.on('error', (streamError) => finish(streamError))
      })
    })
  }

  async test(id) {
    const connection = await this.getConnection(id)
    const config = await this.buildConfig(connection)
    return this.testConfig(config)
  }

  async testConfig(config) {
    const started = Date.now()
    return new Promise((resolve, reject) => {
      const client = new Client()
      let done = false
      let timer = null
      const finish = (error, latencyMs) => {
        if (done) return
        done = true
        if (timer) clearTimeout(timer)
        try {
          client.end()
        } catch {}
        if (error) reject(error)
        else resolve({ latencyMs: latencyMs ?? Date.now() - started })
      }
      timer = setTimeout(() => finish(new Error('连接超时')), READY_TIMEOUT + 5000)
      client.once('ready', () => finish(null, Date.now() - started))
      client.once('error', (error) => finish(error))
      try {
        client.connect(config)
      } catch (error) {
        finish(error)
      }
    })
  }

  async sftpOp(id, fn) {
    return this.withOp(id, (client) => {
      return new Promise((resolve, reject) => {
        client.sftp((error, sftp) => {
          if (error) {
            reject(new Error(`无法启动 SFTP 子系统：${String((error && error.message) || error)}`))
            return
          }
          Promise.resolve(fn(sftp)).then(resolve, reject)
        })
      })
    })
  }

  async readFile(id, remotePath, offset, limit) {
    return this.sftpOp(id, async (sftp) => {
      const stat = await new Promise((resolve, reject) => {
        sftp.stat(remotePath, (error, value) => (error ? reject(error) : resolve(value)))
      })
      if (!stat || typeof stat.size !== 'number') throw new Error('无法读取文件大小')
      const totalBytes = stat.size
      if (totalBytes === 0) {
        return { content: '', totalLines: 0, startLine: 0, endLine: 0, truncated: false, totalBytes: 0 }
      }
      const handle = await new Promise((resolve, reject) => {
        sftp.open(remotePath, 'r', (error, value) => (error ? reject(error) : resolve(value)))
      })
      let buffer
      try {
        const toRead = Math.min(totalBytes, MAX_READ_BYTES)
        buffer = Buffer.alloc(toRead)
        await new Promise((resolve, reject) => {
          let position = 0
          const next = () => {
            if (position >= toRead) {
              resolve()
              return
            }
            handle.read(buffer, position, toRead - position, position, (error, bytesRead) => {
              if (error) {
                reject(error)
                return
              }
              const count = typeof bytesRead === 'number' ? bytesRead : 0
              if (count <= 0) {
                resolve()
                return
              }
              position += count
              next()
            })
          }
          next()
        })
      } finally {
        try {
          handle.close(() => {})
        } catch {}
      }
      const text = buffer.toString('utf8')
      const sourceTruncated = totalBytes > buffer.length
      const lines = text.split(/\r?\n/)
      if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
      const totalLines = sourceTruncated ? -1 : lines.length
      const start = Math.max(0, (offset || 1) - 1)
      const selected = lines.slice(start, start + limit)
      return {
        content: selected.join('\n'),
        totalLines,
        startLine: selected.length > 0 ? start + 1 : 0,
        endLine: selected.length > 0 ? start + selected.length : 0,
        truncated: sourceTruncated || start + limit < lines.length,
        totalBytes,
      }
    })
  }

  async writeFile(id, remotePath, content, createDirectories) {
    const bytes = Buffer.byteLength(content, 'utf8')
    if (bytes > MAX_WRITE_BYTES) {
      throw new Error(`文件内容过大（${bytes} 字节），单次最多写入 ${MAX_WRITE_BYTES} 字节`)
    }
    return this.sftpOp(id, async (sftp) => {
      if (createDirectories) {
        await this.mkdirp(sftp, path.posix.dirname(remotePath))
      }
      await new Promise((resolve, reject) => {
        sftp.writeFile(remotePath, Buffer.from(content, 'utf8'), (error) => (error ? reject(error) : resolve()))
      })
      return { bytes }
    })
  }

  async mkdirp(sftp, directory) {
    if (!directory || directory === '.' || directory === '/') return
    const absolute = directory.startsWith('/')
    const parts = directory.split('/').filter(Boolean)
    let current = absolute ? '' : ''
    for (const part of parts) {
      current = absolute ? `/${part}` : current ? `${current}/${part}` : part
      await new Promise((resolve, reject) => {
        sftp.stat(current, (statError) => {
          if (!statError) {
            resolve()
            return
          }
          sftp.mkdir(current, (mkdirError) => {
            if (!mkdirError) {
              resolve()
              return
            }
            sftp.stat(current, (secondError) => {
              if (!secondError) resolve()
              else reject(mkdirError)
            })
          })
        })
      })
    }
  }
}

/* ------------------------------------------------------------------ */
/* Explicit per-session authorization                                  */
/* ------------------------------------------------------------------ */

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function mentionPattern(token) {
  const escaped = escapeRegExp(token)
  const left = /^[A-Za-z0-9_]/.test(token) ? '(?<![A-Za-z0-9_])' : ''
  const right = /[A-Za-z0-9_]$/.test(token) ? '(?![A-Za-z0-9_])' : ''
  return new RegExp(`${left}${escaped}${right}`, 'i')
}

function connectionsMentioned(connections, message) {
  const matched = []
  for (const connection of connections) {
    const tokens = [connection.name, connection.host].filter((token) => typeof token === 'string' && token.length >= 2)
    if (tokens.some((token) => mentionPattern(token).test(message))) matched.push(connection)
  }
  return matched
}

function extractMessageText(event) {
  const data = event && event.data
  const message = data && typeof data === 'object' && data.message && typeof data.message === 'object' ? data.message : data
  if (!message || typeof message !== 'object' || !Array.isArray(message.content)) return ''
  return message.content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

function findConnectionToken(connections, token) {
  const value = String(token || '').trim()
  if (!value) return undefined
  const lower = value.toLowerCase()
  return connections.find(
    (connection) =>
      connection.id === value ||
      connection.name.toLowerCase() === lower ||
      connection.host.toLowerCase() === lower,
  )
}

function classifyEvent(event, connections) {
  if (!event || typeof event !== 'object') return undefined

  if (event.type === 'command/run' && event.data && event.data.name === 'ssh') {
    let args = String(event.data.args || '').trim()
    if (args.startsWith('/ssh')) args = args.slice(4).trim()
    if (!args || args === 'list') return undefined
    if (args.toLowerCase() === 'off') return { ids: [], cleared: true, source: 'command' }
    let connection = findConnectionToken(connections, args)
    if (!connection) connection = findConnectionToken(connections, args.split(/\s+/)[0])
    if (!connection) return undefined
    return { ids: [connection.id], cleared: false, source: 'command', labels: [connection.name] }
  }

  if (event.type === 'user/message') {
    const rawText = extractMessageText(event)
    const message = rawText.trim()
    if (!message) return undefined
    if (/^\/ssh\s+off$/i.test(message) || /^ssh\s+off$/i.test(message)) {
      return { ids: [], cleared: true, source: 'message' }
    }
    const direct = message.match(/^\/ssh\s+([^\s]+)$/i)
    if (direct) {
      const connection = findConnectionToken(connections, direct[1])
      if (connection) {
        return { ids: [connection.id], cleared: false, source: 'message', labels: [connection.name] }
      }
      return undefined
    }
    if (/^\/ssh$/i.test(message)) return undefined
    const mentioned = connectionsMentioned(connections, message)
    if (mentioned.length === 0) return undefined
    const exact =
      mentioned.length === 1 &&
      (mentioned[0].name.toLowerCase() === message.toLowerCase() ||
        mentioned[0].host.toLowerCase() === message.toLowerCase())
    if (!OPERATIONAL_CUE.test(message) && !exact) return undefined
    return { ids: mentioned.map((connection) => connection.id), cleared: false, source: 'message', labels: mentioned.map((c) => c.name) }
  }

  return undefined
}

async function resolveAuthorization(ctx, connections, agent) {
  if (!agent || !ctx.sessions) return undefined
  let session = ctx.sessions.get(agent.id)
  let depth = 0
  while (session && depth < 4) {
    const events = session.snapshotEvents()
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const decision = classifyEvent(events[index], connections)
      if (decision) return decision
    }
    const parentId = session.header && typeof session.header.parentSession === 'string' ? session.header.parentSession : undefined
    session = parentId ? ctx.sessions.get(parentId) : undefined
    depth += 1
  }
  return undefined
}

function authorizationError(decision, connections, requested) {
  if (!decision) {
    return '没有已授权的远程服务器。请先在会话里明确指定要操作哪一台：发送 /ssh <名称>，或直接说“连接 <名称>”。'
  }
  if (decision.cleared || decision.ids.length === 0) {
    return '当前会话还没有选择远程服务器。请先发送 /ssh <名称> 选择要操作的服务器。'
  }
  const allowed = decision.ids.map((id) => connections.find((connection) => connection.id === id)).filter(Boolean)
  const names = allowed.map((connection) => connection.name).join('、')
  if (requested) {
    return `服务器「${requested}」不在当前会话已授权的范围内。当前已授权：${names}。请先发送 /ssh <名称> 选择它。`
  }
  return `当前会话授权了多台服务器（${names}），请用 connection 参数指定要操作哪一台。`
}

async function resolveTarget(ctx, store, manager, exec, requestedName) {
  const data = await store.read()
  const connections = data.connections
  if (!exec.agent) {
    throw new Error('当前工具调用不在会话上下文中，无法确认用户指定的服务器。')
  }
  const decision = await resolveAuthorization(ctx, connections, exec.agent)
  const requested = String(requestedName || '').trim()

  if (requested) {
    const requestedConnection = findConnectionToken(connections, requested)
    if (!requestedConnection) {
      const names = connections.map((connection) => connection.name).join('、') || '无'
      throw new Error(`找不到服务器「${requested}」。已保存的连接：${names}`)
    }
    if (!decision || decision.cleared || !decision.ids.includes(requestedConnection.id)) {
      throw new Error(authorizationError(decision, connections, requestedConnection.name))
    }
    return { connection: requestedConnection, decision }
  }

  if (!decision || decision.cleared || decision.ids.length === 0) {
    throw new Error(authorizationError(decision, connections, ''))
  }
  if (decision.ids.length > 1) {
    throw new Error(authorizationError(decision, connections, ''))
  }
  const connection = connections.find((item) => item.id === decision.ids[0])
  if (!connection) throw new Error('已授权的服务器已被删除，请重新选择')
  return { connection, decision }
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

function validationSecretPayload(input) {
  const payload = {}
  if (typeof input.password === 'string' && input.password.length > 0) {
    if (input.password.length > MAX_PASSWORD) throw new Error('密码过长')
    payload.password = input.password
  }
  if (typeof input.privateKey === 'string' && input.privateKey.trim().length > 0) {
    if (input.privateKey.length > MAX_PRIVATE_KEY) throw new Error('私钥内容过长')
    payload.privateKey = input.privateKey
  }
  if (typeof input.passphrase === 'string' && input.passphrase.length > 0) {
    if (input.passphrase.length > MAX_PASSPHRASE) throw new Error('密码短语过长')
    payload.passphrase = input.passphrase
  }
  return payload
}

function validateConnectionInput(input, secretInfo) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: '提交的数据格式不正确' }
  }
  const existingPassword = Boolean(secretInfo && secretInfo.password)
  const existingPrivateKey = Boolean(secretInfo && secretInfo.privateKey)
  const name = cleanName(input.name)
  if (!name) return { error: '请填写连接名称（1–80 个字符，不能包含换行）' }
  const host = cleanHost(input.host)
  if (!host) return { error: '请填写有效的主机地址（不能包含空格或换行）' }
  const port = normalizePort(input.port)
  if (!port) return { error: '端口需在 1–65535 之间' }
  const username = cleanUsername(input.username)
  if (!username) return { error: '请填写用户名' }
  const authType = input.authType === 'privateKey' ? 'privateKey' : input.authType === 'password' ? 'password' : undefined
  if (!authType) return { error: '认证方式必须是 password 或 privateKey' }
  const keyPath = typeof input.keyPath === 'string' ? input.keyPath.trim() : ''
  if (keyPath.length > MAX_KEY_PATH || /[\r\n]/.test(keyPath)) return { error: '私钥路径不正确' }
  const secret = validationSecretPayload(input)

  if (authType === 'password') {
    if (!secret.password && !existingPassword) return { error: '请填写登录密码' }
  } else if (!keyPath && !secret.privateKey && !existingPrivateKey) {
    return { error: '请填写私钥文件路径或粘贴私钥内容' }
  }

  return { value: { name, host, port, username, authType, keyPath }, secret }
}

/* ------------------------------------------------------------------ */
/* Host apply                                                          */
/* ------------------------------------------------------------------ */

function registerRpc(ctx, store, manager, operations) {
  const handler = async (endpoint, payload) => {
    const input = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
    if (endpoint === 'snapshot') return { ok: true, value: await operations.snapshot() }
    if (endpoint === 'create') return operations.create(input)
    if (endpoint === 'update') return operations.update(input)
    if (endpoint === 'remove') return operations.remove(input)
    if (endpoint === 'connect') {
      const id = String(input.id || '')
      await manager.connect(id)
      return { ok: true, value: { status: manager.status(id) } }
    }
    if (endpoint === 'disconnect') {
      const id = String(input.id || '')
      const status = await manager.disconnect(id)
      return { ok: true, value: { status } }
    }
    if (endpoint === 'test') {
      const id = String(input.id || '')
      const result = await manager.test(id)
      return { ok: true, value: result }
    }
    if (endpoint === 'testDraft') return operations.testDraft(input)
    return rpcError('not-found', `unknown endpoint: ${String(endpoint)}`)
  }

  for (const endpoint of RPC_ENDPOINTS) {
    ctx.connection.fetch.register({
      path: rpcRoutePath(endpoint),
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: (request) => rpcResponse(endpoint, request, handler),
    })
  }
}

async function rpcResponse(endpoint, request, handler) {
  const contentType = (request.headers.get('content-type') ?? '').split(';', 1)[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    return rpcEnvelope('invalid-request', rpcError('gateway/bad-request', 'content type must be application/json'), 415)
  }
  let message
  try {
    message = await request.json()
  } catch {
    return rpcEnvelope('invalid-request', rpcError('gateway/bad-request', 'body is not JSON'))
  }
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.type !== 'client-request' || typeof message.rpcId !== 'string') {
    return rpcEnvelope('invalid-request', rpcError('gateway/bad-request', 'invalid client-request message'))
  }
  const expected = rpcMethod(endpoint)
  if (message.method !== expected) {
    return rpcEnvelope(
      message.rpcId,
      rpcError('gateway/bad-request', `method ${JSON.stringify(String(message.method))} does not match endpoint ${JSON.stringify(expected)}`),
    )
  }
  try {
    return rpcEnvelope(message.rpcId, await handler(endpoint, message.payload))
  } catch (error) {
    return rpcEnvelope(message.rpcId, rpcError('internal', String((error && error.message) || error)))
  }
}

function createOperations(ctx, store, manager) {
  async function readSecretPayload(id) {
    try {
      const record = await ctx.credentials.readRecord(credentialKey(id))
      if (record && record.kind === 'grant' && record.payload && typeof record.payload === 'object') {
        return record.payload
      }
    } catch {}
    return {}
  }

  async function snapshot() {
    const data = await store.read()
    const connections = []
    for (const connection of data.connections) {
      const secret = await readSecretPayload(connection.id)
      connections.push({
        ...connection,
        hasSecret: Object.keys(secret).length > 0,
        hasPassword: typeof secret.password === 'string' && secret.password.length > 0,
        hasKey: (typeof secret.privateKey === 'string' && secret.privateKey.length > 0) || Boolean(connection.keyPath),
        status: manager.status(connection.id),
      })
    }
    return { connections }
  }

  async function writeSecret(id, secret) {
    if (!secret || Object.keys(secret).length === 0) return
    await ctx.credentials.modifyRecord(credentialKey(id), (current) => {
      const currentPayload =
        current && current.kind === 'grant' && current.payload && typeof current.payload === 'object' ? current.payload : {}
      return { kind: 'grant', payload: { version: 1, ...currentPayload, ...secret } }
    })
  }

  async function create(input) {
    const existingCount = (await store.read()).connections.length
    if (existingCount >= MAX_CONNECTIONS) return rpcError('limit', `最多保存 ${MAX_CONNECTIONS} 台连接`)
    const checked = validateConnectionInput(input, { password: false, privateKey: false })
    if (checked.error) return rpcError('invalid', checked.error)
    const id = `ssh-${Date.now().toString(36)}${randomBytes(3).toString('hex')}`
    const now = new Date().toISOString()
    const connection = { id, ...checked.value, createdAt: now, updatedAt: now }
    try {
      await writeSecret(id, checked.secret)
    } catch (error) {
      return rpcError('credentials', `保存凭据失败：${String((error && error.message) || error)}`)
    }
    try {
      await store.mutate((data) => {
        if (data.connections.length >= MAX_CONNECTIONS) return null
        data.connections.push(connection)
        return data
      })
    } catch (error) {
      await ctx.credentials.deleteRecord(credentialKey(id)).catch(() => {})
      return rpcError('store', String((error && error.message) || error))
    }
    return { ok: true, value: { connection, snapshot: await snapshot() } }
  }

  async function update(input) {
    const id = String(input.id || '')
    const data = await store.read()
    const existing = data.connections.find((item) => item.id === id)
    if (!existing) return rpcError('not-found', '连接不存在，可能已被删除')
    const secret = await readSecretPayload(id)
    const checked = validateConnectionInput(input, {
      password: typeof secret.password === 'string' && secret.password.length > 0,
      privateKey:
        (typeof secret.privateKey === 'string' && secret.privateKey.length > 0) || Boolean(existing.keyPath),
    })
    if (checked.error) return rpcError('invalid', checked.error)
    const next = { ...existing, ...checked.value, updatedAt: new Date().toISOString() }
    const connectionChanged =
      existing.host !== next.host ||
      existing.port !== next.port ||
      existing.username !== next.username ||
      existing.authType !== next.authType ||
      existing.keyPath !== next.keyPath

    try {
      await writeSecret(id, checked.secret)
    } catch (error) {
      return rpcError('credentials', `保存凭据失败：${String((error && error.message) || error)}`)
    }
    try {
      await store.mutate((state) => {
        const index = state.connections.findIndex((item) => item.id === id)
        if (index < 0) return null
        state.connections[index] = next
        return state
      })
    } catch (error) {
      return rpcError('store', String((error && error.message) || error))
    }
    if (connectionChanged) await manager.disconnect(id)
    return { ok: true, value: { connection: next, snapshot: await snapshot() } }
  }

  async function remove(input) {
    const id = String(input.id || '')
    const data = await store.read()
    if (!data.connections.some((item) => item.id === id)) return rpcError('not-found', '连接不存在，可能已被删除')
    manager.forget(id)
    try {
      await store.mutate((state) => {
        state.connections = state.connections.filter((item) => item.id !== id)
        return state
      })
    } catch (error) {
      return rpcError('store', String((error && error.message) || error))
    }
    await ctx.credentials.deleteRecord(credentialKey(id)).catch(() => {})
    return { ok: true, value: { snapshot: await snapshot() } }
  }

  async function testDraft(input) {
    const raw = input && input.connection && typeof input.connection === 'object' ? input.connection : input
    if (!raw || typeof raw !== 'object') return rpcError('invalid', '提交的数据格式不正确')
    const id = typeof raw.id === 'string' ? raw.id : ''
    const existingSecret = id ? await readSecretPayload(id) : {}
    const checked = validateConnectionInput(raw, {
      password: typeof existingSecret.password === 'string' && existingSecret.password.length > 0,
      privateKey:
        (typeof existingSecret.privateKey === 'string' && existingSecret.privateKey.length > 0) || Boolean(raw.keyPath),
    })
    if (checked.error) return rpcError('invalid', checked.error)
    const secret = { ...checked.secret }
    if (!secret.password && existingSecret.password) secret.password = existingSecret.password
    if (!secret.privateKey && existingSecret.privateKey) secret.privateKey = existingSecret.privateKey
    if (!secret.passphrase && existingSecret.passphrase) secret.passphrase = existingSecret.passphrase
    try {
      const config = await manager.buildConfigFromSecret(checked.value, secret)
      const result = await manager.testConfig(config)
      return { ok: true, value: result }
    } catch (error) {
      return rpcError('connect', String((error && error.message) || error))
    }
  }

  return { snapshot, create, update, remove, testDraft }
}

function registerTools(ctx, store, manager) {
  const connectionParam = {
    type: 'string',
    description:
      '已保存的 SSH 连接名称。只有用户在当前会话中明确指定过这台服务器时才可操作；省略时使用当前唯一已授权的服务器。',
  }

  ctx.tools.register({
    name: 'ssh_list',
    description:
      '列出设置中保存的 SSH 服务器及其连接状态。不会连接或操作服务器。需要先由用户在会话里明确指定服务器，才可用其他 ssh_* 工具操作它。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: {
      schema: {
        type: 'object',
        properties: {
          connections: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                host: { type: 'string' },
                port: { type: 'integer' },
                username: { type: 'string' },
                authType: { type: 'string' },
                status: { type: 'string' },
                system: { type: 'string' },
                authorized: { type: 'boolean' },
                lastError: { type: 'string' },
              },
              required: ['id', 'name', 'host', 'port', 'username', 'authType', 'status', 'system', 'authorized', 'lastError'],
              additionalProperties: false,
            },
          },
          authorizedNames: { type: 'array', items: { type: 'string' } },
          authorizationSource: { type: 'string' },
        },
        required: ['connections', 'authorizedNames', 'authorizationSource'],
        additionalProperties: false,
      },
      render: (args, value) => {
        const lines = ['SSH 服务器：']
        if (value.connections.length === 0) lines.push('（设置中还没有保存连接）')
        for (const connection of value.connections) {
          const mark = connection.authorized ? '  ← 当前会话已授权' : ''
          lines.push(
            `- ${connection.name}  ${connection.username}@${connection.host}:${connection.port}  [${connection.authType}]  ${connection.status}${mark}`,
          )
          if (connection.lastError) lines.push(`  错误：${connection.lastError}`)
          if (connection.system) lines.push(`  系统：${connection.system}`)
        }
        lines.push(
          value.authorizedNames.length > 0
            ? `当前会话可用：${value.authorizedNames.join('、')}`
            : '当前会话尚未选择服务器。请让用户发送 /ssh <名称>，或明确说“连接 <名称>”。',
        )
        return text(lines.join('\n'))
      },
    },
    execute: async (_args, exec) => {
      const data = await store.read()
      const decision = exec.agent ? await resolveAuthorization(ctx, data.connections, exec.agent) : undefined
      const authorizedIds = decision && !decision.cleared ? decision.ids : []
      return {
        connections: data.connections.map((connection) => {
          const status = manager.status(connection.id)
          const system = status.system
            ? [status.system.os, status.system.kernel, status.system.arch, status.system.hostname]
                .filter(Boolean)
                .join(' · ')
            : ''
          return {
            id: connection.id,
            name: connection.name,
            host: connection.host,
            port: connection.port,
            username: connection.username,
            authType: connection.authType,
            status: status.state,
            system,
            authorized: authorizedIds.includes(connection.id),
            lastError: status.lastError || '',
          }
        }),
        authorizedNames: authorizedIds
          .map((id) => data.connections.find((connection) => connection.id === id))
          .filter(Boolean)
          .map((connection) => connection.name),
        authorizationSource: decision ? (decision.cleared ? 'cleared' : decision.source) : 'none',
      }
    },
  })

  ctx.tools.register({
    name: 'ssh_exec',
    description:
      '在用户已明确指定的远程服务器上执行一条 shell 命令。仅当用户在当前会话里明确说出了某台已保存服务器后才可使用；若未授权会返回错误。默认超时 30 秒，输出最多 256KB。',
    parameters: {
      type: 'object',
      properties: {
        connection: connectionParam,
        command: { type: 'string', description: '要在远程服务器执行的完整 shell 命令' },
        cwd: { type: 'string', description: '可选：执行前切换到的远程目录' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: 300000, description: '超时毫秒数，默认 30000' },
      },
      required: ['command'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          connection: { type: 'string' },
          command: { type: 'string' },
          stdout: { type: 'string' },
          stderr: { type: 'string' },
          exitCode: { type: 'integer' },
          exitSignal: { type: 'string' },
          truncated: { type: 'boolean' },
          timedOut: { type: 'boolean' },
          durationMs: { type: 'integer' },
        },
        required: ['connection', 'command', 'stdout', 'stderr', 'exitCode', 'exitSignal', 'truncated', 'timedOut', 'durationMs'],
        additionalProperties: false,
      },
      render: (args, value) => {
        const head = `[${value.connection}] $ ${value.command}\n退出码 ${value.exitCode}${value.exitSignal ? `（信号 ${value.exitSignal}）` : ''}，耗时 ${value.durationMs}ms${
          value.timedOut ? '，已超时并被终止' : ''
        }${value.truncated ? '，输出已截断' : ''}`
        const parts = [head]
        if (value.stdout) parts.push(value.stdout)
        if (value.stderr) parts.push(`stderr:\n${value.stderr}`)
        if (!value.stdout && !value.stderr) parts.push('（无输出）')
        return text(parts.join('\n'))
      },
    },
    execute: async (args, exec) => {
      const { connection } = await resolveTarget(ctx, store, manager, exec, args.connection)
      const command = String(args.command || '')
      if (!command) throw new Error('command 不能为空')
      const result = await manager.exec(connection.id, command, {
        cwd: typeof args.cwd === 'string' && args.cwd ? args.cwd : undefined,
        timeoutMs: args.timeoutMs,
      })
      return { connection: connection.name, command, ...result }
    },
  })

  ctx.tools.register({
    name: 'ssh_read_file',
    description:
      '读取用户已明确指定的远程服务器上的文本文件。按行分页：offset 为起始行号（从 1 开始），limit 为行数。仅当用户在当前会话里明确指定了服务器后才可使用。',
    parameters: {
      type: 'object',
      properties: {
        connection: connectionParam,
        path: { type: 'string', description: '远程文件的绝对路径或相对用户主目录的路径' },
        offset: { type: 'integer', minimum: 1, description: '起始行号，默认 1' },
        limit: { type: 'integer', minimum: 1, maximum: 2000, description: '最多读取行数，默认 200' },
      },
      required: ['path'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          connection: { type: 'string' },
          path: { type: 'string' },
          content: { type: 'string' },
          startLine: { type: 'integer' },
          endLine: { type: 'integer' },
          totalLines: { type: 'integer' },
          truncated: { type: 'boolean' },
          totalBytes: { type: 'integer' },
        },
        required: ['connection', 'path', 'content', 'startLine', 'endLine', 'totalLines', 'truncated', 'totalBytes'],
        additionalProperties: false,
      },
      render: (args, value) => {
        const range = value.startLine ? `第 ${value.startLine}–${value.endLine} 行` : '无内容'
        const total = value.totalLines < 0 ? '，文件较大仅读取前 1MB' : `，共 ${value.totalLines} 行`
        return text(
          `[${value.connection}] ${value.path}（${range}${total}${value.truncated ? '，已截断' : ''}）\n${value.content || '（空）'}`,
        )
      },
    },
    execute: async (args, exec) => {
      const { connection } = await resolveTarget(ctx, store, manager, exec, args.connection)
      const remotePath = String(args.path || '')
      if (!remotePath) throw new Error('path 不能为空')
      const offset = Math.max(1, Number(args.offset) || 1)
      const limit = Math.max(1, Math.min(2000, Number(args.limit) || 200))
      const result = await manager.readFile(connection.id, remotePath, offset, limit)
      return { connection: connection.name, path: remotePath, ...result }
    },
  })

  ctx.tools.register({
    name: 'ssh_write_file',
    description:
      '在用户已明确指定的远程服务器上创建或覆盖文本文件。仅当用户在当前会话里明确指定了服务器后才可使用。单次最多写入 4MB。',
    parameters: {
      type: 'object',
      properties: {
        connection: connectionParam,
        path: { type: 'string', description: '远程文件的绝对路径' },
        content: { type: 'string', description: '完整文件内容（会覆盖原文件）' },
        createDirectories: { type: 'boolean', description: '为 true 时自动创建缺失的父目录，默认 false' },
      },
      required: ['path', 'content'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          connection: { type: 'string' },
          path: { type: 'string' },
          bytes: { type: 'integer' },
        },
        required: ['connection', 'path', 'bytes'],
        additionalProperties: false,
      },
      render: (args, value) => text(`[${value.connection}] 已写入 ${value.path}（${value.bytes} 字节）`),
    },
    execute: async (args, exec) => {
      const { connection } = await resolveTarget(ctx, store, manager, exec, args.connection)
      const remotePath = String(args.path || '')
      if (!remotePath) throw new Error('path 不能为空')
      const content = String(args.content ?? '')
      const result = await manager.writeFile(connection.id, remotePath, content, args.createDirectories === true)
      return { connection: connection.name, path: remotePath, bytes: result.bytes }
    },
  })
}

function registerCommand(ctx, store, manager) {
  ctx.commands.register({
    name: 'ssh',
    description: '选择本会话要操作的 SSH 服务器',
    input: { hint: '<连接名称> | off' },
    handler: async (invocation) => {
      const raw = String(invocation.rawInput || '').trim()
      const data = await store.read()
      const connections = data.connections
      if (connections.length === 0) {
        return { kind: 'success', text: '还没有保存任何 SSH 服务器。请先到 设置 → 远程连接 添加连接。' }
      }
      if (!raw || raw.toLowerCase() === 'list') {
        const decision = invocation.agent ? await resolveAuthorization(ctx, connections, invocation.agent) : undefined
        const authorized =
          decision && !decision.cleared
            ? decision.ids.map((id) => connections.find((connection) => connection.id === id)).filter(Boolean)
            : []
        const lines = ['已保存的 SSH 服务器：']
        for (const connection of connections) {
          const status = manager.status(connection.id).state
          const mark = authorized.some((item) => item.id === connection.id) ? '  ← 本会话已选择' : ''
          lines.push(`- ${connection.name}  ${connection.username}@${connection.host}:${connection.port}  ${status}${mark}`)
        }
        lines.push('发送 /ssh <名称> 选择要操作的服务器，发送 /ssh off 取消选择。')
        return { kind: 'success', text: lines.join('\n') }
      }
      if (raw.toLowerCase() === 'off') {
        return { kind: 'success', text: '已取消本会话的 SSH 服务器选择。之后的远程操作需要重新指定服务器。' }
      }
      const connection = findConnectionToken(connections, raw)
      if (!connection) {
        return {
          kind: 'error',
          text: `找不到「${raw}」。已保存：${connections.map((item) => item.name).join('、')}`,
        }
      }
      return {
        kind: 'success',
        text: `本会话已选择 SSH 服务器「${connection.name}」（${connection.username}@${connection.host}:${connection.port}）。接下来涉及远程操作时我会使用它。`,
      }
    },
  })
}

/**
 * Apply the plugin.
 * @param ctx Host plugin context.
 */
export function apply(ctx) {
  const store = new ConnectionStore(dataFilePath())
  const manager = new SSHManager(store, ctx.credentials)
  const operations = createOperations(ctx, store, manager)
  registerRpc(ctx, store, manager, operations)
  registerTools(ctx, store, manager)
  registerCommand(ctx, store, manager)
}

export const __test = {
  ConnectionStore,
  SSHManager,
  normalizeData,
  validateConnectionInput,
  classifyEvent,
  resolveTarget,
  dataFilePath,
  rpcMethod,
  rpcRoutePath,
}
