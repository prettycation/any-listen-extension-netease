import test from 'node:test'
import assert from 'node:assert/strict'
import { toggleLike } from '../src/likes.js'

test('only explicit confirmation can change the remote list', async () => {
  let choice = -1
  const ids = []
  const musicInfo = { name: 'Example', meta: { source: 'wy', musicId: '2' } }
  const host = {
    app: { showMessage: () => choice },
    player: { getPlayInfo: () => ({ list: [{ musicInfo }], info: { index: 0 } }) },
  }
  const toggle = toggleLike(host, { session: () => ({ uid: 5, get(path, q) {
    if (path === '/likelist') return { ids }
    assert.equal(path, '/like')
    if (q.like === 'true') ids.push(q.id)
    else ids.pop()
  } }) })
  await toggle()
  assert.deepEqual(ids, [])
  choice = 1
  await toggle()
  assert.deepEqual(ids, ['2'])
  await toggle()
  assert.deepEqual(ids, [])
  musicInfo.meta.source = 'other'
  await assert.rejects(toggle(), /NetEase/)
})
