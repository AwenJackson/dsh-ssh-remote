/**
 * Local smoke test for the host manager: login, exec, dropped-connection
 * auto-reconnect, then explicit disconnect. Runs a tiny in-process SSH server
 * on 127.0.0.1 with a generated host key, so no real server is required.
 *
 *   node test/manager-smoke.mjs
 */
import { generateKeyPairSync } from 'node:crypto'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import ssh2 from 'ssh2'
import { __test } from '../index.js'

const { Server } = ssh2

const { ConnectionStore, SSHManager } = __test

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitFor(check, label, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await check()) return
    await sleep(100)
  }
  throw new Error(`timed out waiting for ${label}`)
}

function createServer(hostKey) {
  const server = new Server({ hostKeys: [hostKey] }, (client) => {
    client.on('authentication', (context) => {
      if (context.method === 'password' && context.password === 'secret-pass') {
        context.accept()
      } else {
        context.reject()
      }
    })
    client.on('ready', () => {
      client.on('session', (accept) => {
        const session = accept()
        session.on('exec', (acceptExec) => {
          const stream = acceptExec()
          stream.write('hello from smoke server')
          stream.stderr.write('smoke stderr')
          stream.exit(0)
          stream.end()
        })
      })
    })
    client.on('error', () => {})
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port })
    })
  })
}

const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
})
const { server, port } = await createServer(privateKey)
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-ssh-smoke-'))
const storeFile = path.join(dir, 'ssh-remote.json')
const store = new ConnectionStore(storeFile)
const record = { password: 'secret-pass' }
const credentials = {
  async readRecord() {
    return { kind: 'grant', payload: record }
  },
  async modifyRecord() {},
  async deleteRecord() {},
}
const manager = new SSHManager(store, credentials)

try {
  await store.write({
    version: 1,
    connections: [
      {
        id: 'ssh-smoke',
        name: 'Smoke',
        host: '127.0.0.1',
        port,
        username: 'tester',
        authType: 'password',
        keyPath: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  })

  await manager.connect('ssh-smoke')
  await waitFor(() => manager.status('ssh-smoke').state === 'connected', 'initial connection')
  const first = await manager.exec('ssh-smoke', 'ignored', { timeoutMs: 5000 })
  if (!first.stdout.includes('hello from smoke server')) throw new Error('exec stdout missing')

  // Drop the live client; the manager should reconnect by itself.
  manager.records.get('ssh-smoke').client.end()
  await waitFor(() => manager.status('ssh-smoke').state === 'reconnecting', 'reconnecting state')
  await waitFor(() => manager.status('ssh-smoke').state === 'connected', 'reconnected state', 12000)
  const second = await manager.exec('ssh-smoke', 'ignored', { timeoutMs: 5000 })
  if (!second.stdout.includes('hello from smoke server')) throw new Error('exec after reconnect failed')

  await manager.disconnect('ssh-smoke')
  if (manager.status('ssh-smoke').state !== 'idle') throw new Error('disconnect did not reach idle')
  console.log('manager smoke test passed')
} finally {
  await manager.disconnect('ssh-smoke')
  server.close()
  await fs.rm(dir, { recursive: true, force: true })
}
