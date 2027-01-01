import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { preview } from '../qr.mjs'

test('viewer only serves the random path once on loopback', async () => {
  assert.throws(() => preview(Buffer.from('text')), /Invalid PNG/)
  const image = Buffer.from('89504e470d0a1a0a', 'hex')
  const { server, path } = preview(image)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  assert.equal((await fetch(base)).status, 404)
  const res = await fetch(base + path)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.deepEqual(Buffer.from(await res.arrayBuffer()), image)
  assert.equal(server.listening, false)
})
