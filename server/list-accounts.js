import { DatabaseSync } from 'node:sqlite'
import { accountFile } from './accounts.js'
import { existsSync } from 'node:fs'

if (!existsSync(accountFile)) console.log('No account database yet. Start the API first.')
else {
  const db = new DatabaseSync(accountFile, { readOnly: true })
  try {
    console.table(
      db
        .prepare(
          `SELECT provider,COALESCE(display_name,name) AS name,email,datetime(created_at/1000,'unixepoch') AS created_utc,
 datetime(last_login/1000,'unixepoch') AS last_login_utc, login_count FROM accounts ORDER BY last_login DESC`,
        )
        .all(),
    )
  } finally {
    db.close()
  }
}
