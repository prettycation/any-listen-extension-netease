import test from 'node:test'
import assert from 'node:assert/strict'
import { library } from '../src/library.js'
import { discovery } from '../src/discovery.js'

function fixture() {
  const files = new Map()
  const storage = {
    listFiles: async () => [...files.keys()],
    readFile: async key => files.get(key),
    writeFile: async (key, value) => files.set(key, value),
  }
  const open = (get, uid = 1) => library({ session: () => ({ uid, get }) }, [discovery], storage)
  return { files, storage, open }
}

const songs = Array.from({ length: 31 }, (_, i) => ({ id: i + 1, name: 'Track', extra: 'private' }))
const daily = { id: 'daily' }
const history = { sort: 'history' }
const offline = () => { throw Error('offline') }

test('restart restores full picks, isolates accounts and survives offline rollover', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-05-01T21:59:59Z') })
  const { files, open } = fixture()
  await open(() => ({ recommend: songs })).songlistDetail(daily)
  assert.equal(files.size, 1)
  assert.doesNotMatch(files.get('daily-1-2026-05-01.json'), /private/)
  assert.equal((await open(offline).songlistDetail(daily)).total, 31)
  await assert.rejects(open(offline, 10).songlist(history), /offline/)
  await assert.rejects(open(offline, 10).songlistDetail(daily), /offline/)
  t.mock.timers.tick(1000)
  await open(() => ({ recommend: songs.slice(1) })).songlistDetail(daily)
  t.mock.timers.tick(86400000 * 3)
  const api = open(offline)
  const { list } = await api.songlist(history)
  assert.deepEqual(list.map(x => x.id), ['history:2026-05-02', 'history:2026-05-01'])
  const last = await api.songlistDetail({ ...list[1], page: 2 })
  assert.equal(last.total, 31)
  assert.equal(last.list[0].meta.musicId, '31')
})

test('merge dates before pagination and fall back for a corrupt archive', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-05-04T12:00Z') })
  const { files, open } = fixture()
  files.set('daily-1-2026-05-02.json', '{')
  files.set('daily-1-2026-05-03.json', JSON.stringify(songs))
  const api = open(path => path.endsWith('/detail')
    ? { data: { songs: songs.slice(0, 2) } }
    : { data: { dates: ['2026-05-01', '2026-05-03'] } })
  const page = await api.songlist({ ...history, page: 2, limit: 1 })
  assert.equal(page.total, 3)
  assert.equal(page.list[0].id, 'history:2026-05-02')
  assert.equal((await api.songlistDetail(page.list[0])).total, 2)
  assert.equal((await api.songlistDetail({ id: 'history:2026-05-03' })).total, 31)
})

test('a request spanning 06:00 cannot populate the previous date', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-05-01T21:59:59Z') })
  const { files, open } = fixture()
  let first = true
  const api = open(path => {
    if (path.endsWith('/detail')) return { data: { songs: songs.slice(0, 2) } }
    if (first) t.mock.timers.tick(1000)
    first = false
    return { recommend: songs }
  })
  await assert.rejects(api.songlistDetail(daily))
  assert.equal(files.size, 0)
  assert.equal((await api.songlistDetail(daily)).total, 31)
  assert.equal((await api.songlistDetail({ id: 'history:2026-05-01' })).total, 2)
  assert.deepEqual([...files.keys()], ['daily-1-2026-05-02.json'])
})
