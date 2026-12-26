import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const accountFile = fileURLToPath(new URL('./data/accounts.sqlite', import.meta.url))
const derive = promisify(scrypt)
const hash = (password, salt) =>
  derive(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })
const profile =
  'provider, COALESCE(display_name,name) AS name, bio, email, created_at AS createdAt, last_login AS lastLogin, login_count AS loginCount'

export function openAccounts(path = accountFile) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(path, { timeout: 3000 })
  db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON')
  db.exec(`CREATE TABLE IF NOT EXISTS accounts (
   provider TEXT NOT NULL CHECK(provider IN ('google','local')),
   subject TEXT NOT NULL,
   name TEXT NOT NULL,
   email TEXT,
   salt BLOB,
   password_hash BLOB,
   created_at INTEGER NOT NULL,
   last_login INTEGER NOT NULL,
   login_count INTEGER NOT NULL DEFAULT 1,
   PRIMARY KEY(provider,subject)
 ) STRICT`)
  const fields = db.prepare('PRAGMA table_info(accounts)').all()
  if (!fields.some((f) => f.name === 'display_name'))
    db.exec('ALTER TABLE accounts ADD COLUMN display_name TEXT')
  if (!fields.some((f) => f.name === 'bio'))
    db.exec("ALTER TABLE accounts ADD COLUMN bio TEXT NOT NULL DEFAULT ''")
  const update = db.prepare(
    `UPDATE accounts SET display_name=?,bio=? WHERE provider=? AND subject=? RETURNING ${profile}`,
  )
  const fetchProfile = db.prepare(`SELECT ${profile} FROM accounts WHERE provider=? AND subject=?`)
  const google = db.prepare(`INSERT INTO accounts(provider,subject,name,email,created_at,last_login)
 VALUES ('google',?,?,?,?,?)
 ON CONFLICT(provider,subject) DO UPDATE SET name=excluded.name,email=excluded.email,
 last_login=excluded.last_login,login_count=login_count+1 RETURNING ${profile}`)
  const register =
    db.prepare(`INSERT INTO accounts(provider,subject,name,email,salt,password_hash,created_at,last_login)
 VALUES ('local',?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING ${profile}`)
  const credentials = db.prepare(
    "SELECT salt,password_hash FROM accounts WHERE provider='local' AND subject=?",
  )
  const login = db.prepare(`UPDATE accounts SET last_login=?,login_count=login_count+1
 WHERE provider='local' AND subject=? RETURNING ${profile}`)
  return {
    google({ sub, name, email }) {
      const now = Date.now()
      return google.get(sub, name || email, email, now, now)
    },
    profile({ provider, id }) {
      return fetchProfile.get(provider, id)
    },
    update({ provider, id }, name, bio) {
      return update.get(name, bio, provider, id)
    },
    async local(action, username, password) {
      const id = username.toLowerCase()
      const record = credentials.get(id)
      const salt = record?.salt ?? randomBytes(16)
      const key = await hash(password, salt)
      const now = Date.now()
      if (action === 'register') return register.get(id, username, null, salt, key, now, now)
      if (!record || !timingSafeEqual(key, record.password_hash)) return null
      return login.get(now, id)
    },
    close() {
      db.close()
    },
  }
}
