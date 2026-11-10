// Minimal static server for web/dist with gzip (simulates a typical static host). Port from argv (default 4191).
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist')
const port = +(process.argv[2] || 4191)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' }
const cache = new Map()
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (p === '/') p = '/index.html'
  const f = path.join(root, p)
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('nf') }
  const ext = path.extname(f)
  const gz = /gzip/.test(req.headers['accept-encoding'] || '') && !/woff2?|png/.test(ext)
  let body = fs.readFileSync(f)
  if (gz) { if (!cache.has(f)) cache.set(f, zlib.gzipSync(body, { level: 6 })); body = cache.get(f) }
  res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'content-length': body.length, ...(gz ? { 'content-encoding': 'gzip' } : {}), 'cache-control': 'no-cache' })
  res.end(req.method === 'HEAD' ? undefined : body)
}).listen(port, '127.0.0.1', () => console.log('gzserve on', port))
