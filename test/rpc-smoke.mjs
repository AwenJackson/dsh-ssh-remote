/**
 * Local smoke test for the settings RPC surface: create, inspect, rename,
 * delete a connection and confirm the credential record is written/removed.
 * Uses a temporary registry file, never the real $DSH_HOME store.
 *
 *   node test/rpc-smoke.mjs
 */
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-ssh-rpc-'))
const storeFile = path.join(dir, 'ssh-remote.json')
process.env.DSH_SSH_REMOTE_FILE = storeFile

const routes = []
const secrets = new Map()
let tools = []
let commands = []
const ctx = {
  connection: {
    fetch: {
      register(route) {
        routes.push(route)
        return () => {}
      },
    },
  },
  tools: {
    register(definition) {
      tools.push(definition)
      return () => {}
    },
  },
  commands: {
    register(definition) {
      commands.push(definition)
      return () => {}
    },
  },
  credentials: {
    async readRecord(key) {
      return secrets.get(key)
    },
    async modifyRecord(key, mutate) {
      const current = secrets.get(key)
      const next = mutate(current)
      if (next === undefined) secrets.delete(key)
      else secrets.set(key, next)
    },
    async deleteRecord(key) {
      return secrets.delete(key)
    },
  },
  sessions: {
    get() {
      return undefined
    },
  },
}

const { apply } = await import('../index.js')
apply(ctx)

async function call(endpoint, payload) {
  const route = routes.find((item) => item.path.endsWith(`/${endpoint}`))
  if (!route) throw new Error(`missing route ${endpoint}`)
  const response = await route.fetch(
    new Request(`http://localhost${route.path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'client-request',
        rpcId: 'rpc-smoke',
        method: `dsh-ssh-remote/${endpoint}`,
        payload,
      }),
    }),
  )
  const envelope = await response.json()
  return envelope.result
}

try {
  const initial = await call('snapshot', {})
  if (!initial.ok || initial.value.connections.length !== 0) throw new Error('initial snapshot not empty')

  const created = await call('create', {
    name: 'Smoke server',
    host: '127.0.0.1',
    port: 2222,
    username: 'tester',
    authType: 'password',
    password: 'secret-pass',
  })
  if (!created.ok) throw new Error(`create failed: ${JSON.stringify(created)}`)
  const id = created.value.connection.id
  if (!secrets.has(`dsh-ssh-remote/${id}`)) throw new Error('credential record was not written')

  const renamed = await call('update', {
    id,
    name: 'Renamed smoke server',
    host: '127.0.0.1',
    port: 2222,
    username: 'tester',
    authType: 'password',
    keyPath: '',
  })
  if (!renamed.ok) throw new Error(`rename failed: ${JSON.stringify(renamed)}`)
  if (renamed.value.connection.name !== 'Renamed smoke server') throw new Error('rename was not applied')

  const removed = await call('remove', { id })
  if (!removed.ok) throw new Error(`remove failed: ${JSON.stringify(removed)}`)
  if (secrets.has(`dsh-ssh-remote/${id}`)) throw new Error('credential record was not removed')
  if ((await call('snapshot', {})).value.connections.length !== 0) throw new Error('connection was not removed')

  const duplicate = await call('create', {
    name: 'Another name',
    host: '127.0.0.1',
    port: 22,
    username: 'tester',
    authType: 'password',
    password: 'secret-pass',
  })
  if (!duplicate.ok) throw new Error(`second create failed: ${JSON.stringify(duplicate)}`)
  await call('remove', { id: duplicate.value.connection.id })

  console.log('rpc smoke test passed')
} finally {
  await fs.rm(dir, { recursive: true, force: true })
}
