import test from 'node:test'
import assert from 'node:assert/strict'
import { discovery, searches } from '../src/discovery.js'
import { library } from '../src/library.js'

test('history lists only available dates and forwards selected date', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-02-01T12:00Z') })
  const api = library({ session: () => ({ get(path, q) {
    if (path === '/history/recommend/songs') return { data: { dates: ['2026-01-01', { date: '2026-01-02' }] } }
    assert.equal(path, '/history/recommend/songs/detail')
    assert.equal(q.date, '2026-01-02')
    return { recommendData: { dailySongs: [{ id: 9, name: 'Example' }] } }
  } }) }, [discovery])
  const { list } = await api.songlist({ sort: 'history' })
  assert.equal((await api.songlistDetail(list[1])).list[0].meta.musicId, '9')
})

test('artist search returns navigable playlist IDs', async () => {
  const api = searches({ session: () => ({ get(path, q) {
    assert.equal(q.type, 100)
    return { result: { artists: [{ id: 2, name: q.keywords }] } }
  } }) })
  assert.equal((await api.songlistSearch({ keyword: 'artist:Test' })).list[0].id, 'artist:2')
})

test('history shares the current cycle and retains the last loaded day across 06:00', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-05-01T21:59:59Z') })
  let uid = 1, calls = 0
  const songs = Array.from({ length: 31 }, (_, i) => ({ id: i + 1, name: 'Track' }))
  const api = library({ session: () => ({ uid, get(path) {
    if (path === '/recommend/songs') {
      calls++
      return { data: { songs } }
    }
    assert.equal(path, '/history/recommend/songs/detail')
    return { data: { songs: songs.slice(0, 2) } }
  } }) }, [discovery])
  const open = id => api.songlistDetail({ id })
  const date = 'history:2026-05-01'
  assert.equal((await open(date)).total, 31)
  await open('daily')
  assert.equal(calls, 1)
  t.mock.timers.tick(1000)
  assert.equal((await open(date)).total, 31)
  await open('daily')
  assert.equal(calls, 2)
  assert.equal((await open(date)).total, 31)
  uid = 2
  assert.equal((await open(date)).total, 2)
})
