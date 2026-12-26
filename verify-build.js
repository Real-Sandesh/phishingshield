import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { join, basename } from 'node:path'
const env = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {}
const secrets = [...Object.entries(env), ...Object.entries(process.env)]
  .filter(([key, v]) => /KEY|TOKEN|SECRET|PASSWORD|CLIENT_ID/i.test(key) && v.length >= 8)
  .map(([, v]) => Buffer.from(v))
for (const file of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  if (/^\.env|^client_secret.*\.json$|credentials.*\.json$|\.(pem|key|sqlite.*|db.*|p12|pfx|jks|keystore|sql|bak|dump|map)$/i.test(basename(file.name))) throw Error('Unexpected private file in dist')
  const content = readFileSync(join(file.parentPath, file.name))
  if (secrets.some((secret) => content.includes(secret)))
    throw Error('A local secret appeared in the client build')
}
console.log('Checked dist for private files and configured secret values.')
