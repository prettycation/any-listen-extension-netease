import test from 'node:test'
import assert from 'node:assert/strict'
import { library } from '../src/library.js'

export const song = { id: 42, name: 'Test', ar: [{ name: 'A' }], dt: 62000, al: { name: 'B' } }

test('daily picks survive Beijing midnight and roll over at 06:00', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-05-01T15:59:59Z') })
  let calls = 0
  const api = library({ session: () => ({ uid: 1, get(path) {
    assert.equal(path, '/recommend/songs')
    calls++
    return { data: { dailySongs: [{ ...song, id: 41 + calls }] } }
  } }) })
  const daily = () => api.songlistDetail({ id: 'daily' })
  const [track] = (await daily()).list
  assert.deepEqual([track.meta.source, track.meta.musicId, track.interval, track.singer], ['wy', '42', '1:02', 'A'])
  assert.equal(calls, 1)
  t.mock.timers.tick(1000)
  assert.equal((await daily()).list[0].meta.musicId, '42')
  t.mock.timers.tick(6 * 3600000)
  assert.equal((await daily()).list[0].meta.musicId, '43')
  assert.equal(calls, 2)
})

test('likes use the requested page only', async () => {
  const api = library({ session: () => ({ uid: 1, get(path, q) {
    if (path === '/likelist') return { ids: [7, 42] }
    assert.equal(q.ids, '42')
    return { songs: [song] }
  } }) })
  assert.equal((await api.songlistDetail({ id: 'likes', page: 2, limit: 1 })).total, 2)
})
