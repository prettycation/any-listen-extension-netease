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

test('confirmation uses the current credentials and skips redundant writes', async () => {
  for (const scenario of ['renew', 'changed', 'other']) {
    let confirmed = false
    let liked = false
    const writes = []
    const musicInfo = { name: 'Track', meta: { source: 'wy', musicId: '8' } }
    const toggle = toggleLike({
      player: { getPlayInfo: () => ({ list: [{ musicInfo }], info: { index: 0 } }) },
      app: { showMessage(_, options) {
        if (options) {
          confirmed = true
          liked = scenario === 'changed'
        }
        return 1
      } },
    }, { session() {
      const fresh = confirmed
      return { uid: fresh && scenario === 'other' ? 2 : 1, get(path) {
        if (path === '/likelist') return { ids: liked ? [8] : [] }
        writes.push([path, fresh])
        liked = true
      } }
    } })
    if (scenario === 'other') await assert.rejects(toggle(), /Account changed/)
    else await toggle()
    assert.deepEqual(writes, scenario === 'renew' ? [['/like', true]] : [])
  }
})
