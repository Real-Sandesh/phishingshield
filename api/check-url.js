import {createHandler} from '../server/handler.js'
// The function never imports SQLite or starts a listening server.
const handle = createHandler()
function validOrigin(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.origin === value
  } catch {
    return false
  }
}
export default function check(req, res) {
  if (!validOrigin(process.env.APP_ORIGIN)) {
    res.writeHead(503, {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(JSON.stringify({ error: 'Inspection unavailable.' }))
    return
  }
  return handle(req, res)
}
