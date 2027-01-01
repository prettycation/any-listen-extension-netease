import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyCache, scheduleDaily } from '../src/daily.js'

test('06:00 Beijing prefetch, concurrent reuse, account isolation and retries', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.parse('2026-05-01T21:59:59Z') })
  const load = dailyCache()
  let calls = 0
  const session = { uid: 1, get: () => ({ recommend: [{ id: ++calls }] }) }
  const open = () => load(session)
  scheduleDaily(open)
  await Promise.all([open(), open()])
  assert.equal(calls, 1)
  t.mock.timers.tick(1000)
  await Promise.resolve()
  assert.equal(calls, 2)
  assert.equal((await open())[0].id, 2)
  await assert.rejects(load({ uid: 2, get: () => ({ recommend: [] }) }))
  assert.equal((await load({ ...session, uid: 2 }))[0].id, 3)
  t.mock.timers.tick(86400000)
  await Promise.resolve()
  assert.equal(calls, 4)
})
