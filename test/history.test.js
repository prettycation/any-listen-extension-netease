import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHistory } from '../src/history.js'

test('opt in, ignore seeking, report once, stop on disable', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  let configure, event
  const calls = []
  const musicInfo = { meta: { source: 'wy', musicId: '99' } }
  await registerHistory({
    configuration: { getConfigs: () => [], onConfigChanged: f => { configure = f } },
    player: { onPlayerEvent: f => { event = f }, getPlayInfo: () => ({ list: [{ musicInfo }], info: { index: 0 } }) },
  }, { session: () => ({ get: (...args) => calls.push(args) }) })
  async function play(count) {
    await event({ action: 'status', data: ['playing', true] })
    for (let i = 0; i <= count; i++) {
      t.mock.timers.tick(1000)
      await event({ action: 'progress', data: { nowPlayTime: i + (i > 2 ? 80 : 0) } })
    }
  }
  await play(50)
  configure(['scrobble'], { scrobble: true })
  await play(30)
  assert.equal(calls.length, 0)
  await play(50)
  assert.deepEqual(calls, [['/scrobble/v1', { id: '99', time: 30 }]])
  configure(['scrobble'], { scrobble: false })
  await play(50)
  assert.equal(calls.length, 1)
})

test('enabling history during playback counts only subsequent progress', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  let configure, event
  const calls = []
  const musicInfo = { meta: { source: 'wy', musicId: '7' } }
  await registerHistory({
    configuration: { getConfigs: () => [false], onConfigChanged: f => { configure = f } },
    player: { onPlayerEvent: f => { event = f }, getPlayInfo: () => ({ list: [{ musicInfo }], info: { index: 0 } }) },
  }, { session: () => ({ get: (...args) => calls.push(args) }) })
  await event({ action: 'status', data: ['playing', true] })
  for (let i = 0; i <= 50; i++) {
    if (i === 20) configure(['scrobble'], { scrobble: true })
    t.mock.timers.tick(1000)
    assert.equal(calls.length, 0)
    await event({ action: 'progress', data: { nowPlayTime: i } })
  }
  assert.deepEqual(calls, [['/scrobble/v1', { id: '7', time: 30 }]])
})
