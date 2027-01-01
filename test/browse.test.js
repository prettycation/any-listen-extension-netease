import test from 'node:test'
import assert from 'node:assert/strict'
import { library } from '../src/library.js'
import { browse } from '../src/browse.js'

test('charts and private cloud metadata remain distinct', async () => {
  const api = library({ session: () => ({ get(path) {
    if (path === '/toplist') return { list: [{ name: 'Chart', id: 4 }] }
    assert.equal(path, '/user/cloud')
    return { count: 2, data: [{ songId: 8, songName: 'Cloud track' }, { fileName: 'Missing ID' }] }
  } }) }, [browse])
  assert.equal((await api.songlist({ sort: 'charts' })).list[0].id, '4')
  const cloud = await api.songlistDetail({ id: 'cloud' })
  assert.equal(cloud.list.length, 1)
  assert.equal(cloud.list[0].meta.neteaseCloud, true)
})
