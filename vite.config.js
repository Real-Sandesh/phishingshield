import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

// Reuse the static hosting policy when previewing the production build locally.
const headers = Object.fromEntries(
  readFileSync(new URL('./public/_headers', import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const index = line.indexOf(':')
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    }),
)
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'production-policy',
      apply: 'build',
      transformIndexHtml(html) {
        const policy = headers['Content-Security-Policy'].split('; frame-ancestors')[0]
        return html.replace(
          '<head>',
          '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">',
        )
      },
    },
  ],
  server: {
    headers: {
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': headers['Permissions-Policy'],
    },
    watch: { ignored: ['**/server/data/**'] },
    fs: { deny: ['**/*.sqlite*', '.env', '.env.*', '*.{crt,pem,key}', '**/.git/**', '**/server/**'] },
    proxy: { '/api': 'http://127.0.0.1:8791' },
  },
  preview: { headers, proxy: { '/api': 'http://127.0.0.1:8791' } },
})
