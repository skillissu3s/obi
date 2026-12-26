// The vault registry other programs read (see registry.js), written by a real
// desktop server on a scratch data directory. Run with: npm test
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const byHand = { name: 'Elsewhere', path: path.join(tmpdir(), 'obi-by-hand') }
let child, dir, base, cookie, file

const vaults = () => JSON.parse(readFileSync(file, 'utf8')).vaults
const call = async (method, url, body) => {
  const res = await fetch(base + url, { method, headers: { 'content-type': 'application/json', 'x-obi': '1', cookie }, body: body && JSON.stringify(body) })
  assert.equal(res.status, 200, `${method} ${url}`)
  return res.json()
}
const freePort = () =>
  new Promise((resolve) => {
    const s = createServer()
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
  })

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'obi-registry-'))
  file = path.join(dir, 'home', '.obi', 'vaults.json')
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, '\uFEFF' + JSON.stringify({ vaults: [byHand] }))
  const port = await freePort()
  base = `http://127.0.0.1:${port}`
  child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), DATA_DIR: path.join(dir, 'data'), OBI_DESKTOP: '1', OBI_DESKTOP_WEB: '1', OBI_REGISTRY: file },
    stdio: 'ignore',
  })
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${base}/desktop-web`, { redirect: 'manual' })
      cookie = res.headers.getSetCookie()[0].split(';')[0]
      break
    } catch (e) {
      if (i > 100) throw e
      await new Promise((r) => setTimeout(r, 100))
    }
  }
})

after(async () => {
  const gone = new Promise((r) => child.once('exit', r))
  child.kill()
  await gone
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
})

test('a vault is listed when it is made, follows its settings, and goes when it is removed', async () => {
  assert.deepEqual(vaults(), [byHand])
  const at = path.join(dir, 'Notes é')
  const { vault } = await call('POST', '/api/desktop/vaults', { dir: at, name: 'Mine' })
  assert.deepEqual(vaults(), [{ name: 'Mine', path: at, daily: 'Daily', dailyFormat: 'YYYY-MM-DD', projects: 'Projects', attachments: 'attachments' }, byHand])

  await call('PATCH', `/api/workspaces/${vault.id}`, { name: 'Renamed', settings: { dailyFolder: 'Journal' } })
  assert.equal(vaults()[0].name, 'Renamed')
  assert.equal(vaults()[0].daily, 'Journal')
  assert.equal(vaults().length, 2)

  await call('DELETE', `/api/desktop/vaults/${vault.id}`)
  assert.deepEqual(vaults(), [byHand])
  assert.ok(existsSync(at)) // the notes stay
})
