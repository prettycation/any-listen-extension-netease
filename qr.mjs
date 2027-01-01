import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

// Executed inside the Web container. Only read previews created after startup.
async function watch() {
  const fs = require('node:fs')
  const started = Date.now()
  console.error('已连接，请在搜索框输入 > SSH / Connected. Search for > SSH in Any Listen')
  const file = '/server/data/app/extension/datas/netease-library/storage/qr-preview.json'
  for (let i = 0; i < 240; i++) {
    try {
      const { created, data } = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (created >= started && created <= Date.now() && typeof data === 'string') {
        process.stdout.write(data)
        return
      }
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  process.exitCode = 1
}

export function preview(image) {
  if (image.length > 512000 || image.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
    throw Error('Invalid PNG')
  const path = '/' + randomBytes(24).toString('hex')
  const server = createServer((req, res) => {
    if (req.method !== 'GET' || req.url !== path) return res.writeHead(404).end()
    res.writeHead(200, {
      'Content-Type': 'image/png', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'Connection': 'close',
    }).end(image)
    server.close()
  })
  const timer = setTimeout(() => server.close(), 60000)
  server.on('close', () => clearTimeout(timer))
  return { server, path }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.argv[2] ?? ''
  if (!/^[a-zA-Z0-9][a-zA-Z0-9@_.-]*$/.test(host)) throw Error('Usage: node qr.mjs SSH_HOST')
  const remote = spawn('ssh', ['-T', host,
    'docker exec -i "$(docker ps -q --filter publish=9500)" node --input-type=commonjs -'],
    { stdio: ['pipe', 'pipe', 'inherit'] })
  remote.stdin.end('(' + watch.toString() + ')()')
  let data = ''
  remote.stdout.setEncoding('utf8').on('data', chunk => { data += chunk })
  remote.on('close', code => {
    if (code !== 0 || !data) throw Error('SSH failed or no new preview appeared within two minutes')
    const { server, path } = preview(Buffer.from(data, 'base64'))
    server.listen(0, '127.0.0.1', () => {
      console.log('打开一次性链接 / Open once: http://127.0.0.1:' + server.address().port + path)
    })
  })
}
