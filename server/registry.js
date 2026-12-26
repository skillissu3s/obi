// Which vaults are on this computer, for other programs: an AI agent with the
// Obi skill (skills/obi) reads this file to find the notes, and edits them in
// place. The desktop app keeps it up to date, in ~/.obi/vaults.json:
//
//   { "vaults": [{ "name", "path", "daily", "dailyFormat", "projects", "attachments" }] }
//
// `daily`, `projects` and `attachments` are folders inside the vault. A vault
// added to the file by hand stays there. Only the desktop app sets
// OBI_REGISTRY; without it (a web server, a test) nothing is written.
import fs from 'node:fs'
import path from 'node:path'
import { all, parseJSON } from './db.js'

const FILE = process.env.OBI_REGISTRY || ''

const key = (dir) => {
  const p = path.resolve(String(dir))
  return process.platform === 'win32' ? p.toLowerCase() : p
}

const entry = (w) => {
  const s = parseJSON(w.settings)
  return {
    name: w.name,
    path: w.dir,
    daily: s.dailyFolder ?? 'Daily',
    dailyFormat: s.dailyFormat || 'YYYY-MM-DD',
    projects: s.projectsFolder || 'Projects',
    attachments: s.attachmentsFolder ?? 'attachments',
  }
}

/** The file's vaults with Obi's own (`known`) brought up to date, and without the folder `forget` */
export function mergeVaults(listed, known, forget = null) {
  const skip = new Set(known.map((v) => key(v.path)))
  if (forget) skip.add(key(forget))
  const byHand = (Array.isArray(listed) ? listed : []).filter((v) => v && typeof v.path === 'string' && v.path && !skip.has(key(v.path)))
  return [...known, ...byHand]
}

/** Writes the vaults Obi knows to the registry; `forget` is the folder of one just removed */
export function updateRegistry({ forget = null } = {}) {
  if (!FILE) return
  try {
    let was = ''
    try {
      was = fs.readFileSync(FILE, 'utf8')
    } catch {}
    const known = all('SELECT name, dir, settings FROM workspaces WHERE dir IS NOT NULL ORDER BY created_at').map(entry)
    const listed = parseJSON(was.replace(/^\uFEFF/, ''))?.vaults
    const text = JSON.stringify({ vaults: mergeVaults(listed, known, forget) }, null, 2) + '\n'
    if (text === was) return
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    const tmp = `${FILE}.${process.pid}.tmp`
    fs.writeFileSync(tmp, text)
    fs.renameSync(tmp, FILE)
  } catch (e) {
    console.error('[registry]', e.message) // a convenience: never in the way of the app
  }
}
