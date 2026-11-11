// Tiny CORS static server for an alternative glb (A/B load timing under network throttle). node glbserve.mjs <file> <port>
import http from 'node:http'
import fs from 'node:fs'
const [file, port] = process.argv.slice(2)
http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'model/gltf-binary', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(r) }).listen(+port, () => console.log('serving', file, port))
