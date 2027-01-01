import test from 'node:test'
import assert from 'node:assert/strict'
import { discovery, searches } from '../src/discovery.js'
import { library } from '../src/library.js'

test('history lists only available dates and forwards selected date', async () => {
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
