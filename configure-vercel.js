import { readFileSync, writeFileSync } from 'node:fs'
import { isIP } from 'node:net'
import { pathToFileURL } from 'node:url'
import { normalize } from './server/network.js'

export function deploymentConfig(backend) {
  if (backend !== undefined) {
    let valid = false
    try {
      const url = normalize(backend)
      valid = url.protocol === 'https:' && url.origin === backend &&
        !url.hostname.startsWith('[') && !isIP(url.hostname)
    } catch {
      // Do not echo invalid configuration, which could contain credentials.
    }
    if (!valid) throw Error('Expected the exact HTTPS origin of the trusted API host')
  }
  const headers = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8')
    .trim().split(/\r?\n/).slice(1).map(line => {
      const pos = line.indexOf(':')
      return { key: line.slice(0, pos).trim(), value: line.slice(pos + 1).trim() }
    })
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: 'vite',
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    functions: { 'api/check-url.js': { maxDuration: 30 } },
    headers: [
      { source: '/(.*)', headers },
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ],
    rewrites: [
      { source: '/api/auth/:path*', destination: backend ? backend + '/api/auth/:path*' : '/api/cloud-auth?action=:path*' },
      { source: '/((?!api(?:/|$)|assets/|.*\\.[^/]+$).*)', destination: '/index.html' },
    ],
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length > 3) throw Error('Specify a single trusted API origin')
  writeFileSync('vercel.json', JSON.stringify(deploymentConfig(process.argv[2]), null, 2) + '\n')
}
