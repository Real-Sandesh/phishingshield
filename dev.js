import { createServer } from 'vite'
import { createApi } from './server/index.js'
import { once } from 'node:events'

const api = createApi()
api.listen(8791, '127.0.0.1')
await once(api, 'listening')
try {
  const web = await createServer({ server: { port: 5174, strictPort: true } })
  // Vite replaces the HTTP server on config changes. Keep the API alive across restarts.
  process.once('SIGTERM', () => {
    api.close()
    void web.close()
  })
  await web.listen()
  web.printUrls()
} catch (error) {
  api.close()
  throw error
}
