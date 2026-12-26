import http from 'node:http'
import { pathToFileURL } from 'node:url'
import {createHandler} from './handler.js'
import { createAuth } from './auth.js'
export function createApi(scan, auth = createAuth()) {
  const server=http.createServer({headersTimeout:6000,requestTimeout:10000,maxHeaderSize:8192},createHandler(scan,auth))
  server.once('close', () => auth?.close?.())
  return server
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApi().listen(8791, '127.0.0.1', () =>
    console.log('PhishingShield API listening on 127.0.0.1:8791'),
  )
}
