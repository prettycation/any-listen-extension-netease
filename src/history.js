import { currentTrack } from './likes.js'

export async function registerHistory(host, account) {
  const key = 'scrobble'
  let state
  let enabled = false
  function reset() {
    state = { elapsed: 0, sent: false }
  }
  function configure(value) {
    const playing = state?.playing ?? false
    enabled = value === true
    reset()
    state.playing = playing
  }
  configure((await host.configuration.getConfigs([key]))[0])
  host.configuration.onConfigChanged((keys, config) => {
    if (keys.includes(key)) configure(config[key])
  })
  host.player?.onPlayerEvent(async ({ action, data }) => {
    if (action === 'musicChanged') return reset()
    const s = state
    if (action === 'status') {
      s.playing = data[0] === 'playing'
      s.last = undefined
      return
    }
    if (!enabled || action !== 'progress' || !s.playing || s.sent) return
    const now = Date.now()
    const delta = data.nowPlayTime - s.last
    const wall = (now - s.at) / 1000
    s.last = data.nowPlayTime
    s.at = now
    if (!(delta > 0 && wall > 0 && wall <= 10 && delta <= wall * 2 + 0.5)) return
    s.elapsed += Math.min(delta, wall)
    if (s.elapsed < 30) return
    s.sent = true
    try {
      const { id } = await currentTrack(host.player)
      const { get } = await account.session()
      if (state === s && enabled) await get('/scrobble/v1', { id, time: Math.floor(s.elapsed) })
    } catch {
      // Best effort. Never retry writes or log account data.
    }
  })
}
