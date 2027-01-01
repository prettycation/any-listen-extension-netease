const day = 86400000
// 06:00 UTC+8 is 22:00 UTC on the preceding calendar day.
const shifted = () => Date.now() + 7200000

export function dailyCache() {
  let entry
  return async function load({ uid, get }) {
    const cycle = Math.floor(shifted() / day)
    if (entry?.uid === uid && entry?.cycle === cycle) return entry.promise
    const promise = Promise.resolve().then(async () => {
      const res = await get('/recommend/songs')
      const songs = res.data?.dailySongs ?? res.recommend
      if (!Array.isArray(songs) || !songs.length) throw Error('Daily picks are unavailable. Try again later.')
      return songs
    })
    entry = { uid, cycle, promise }
    try {
      return await promise
    } catch (error) {
      if (entry?.promise === promise) entry = undefined
      throw error
    }
  }
}

export function scheduleDaily(refresh) {
  if (typeof setTimeout !== 'function') return
  setTimeout(() => {
    scheduleDaily(refresh)
    // An absent login or transient failure can be retried on the next open.
    void refresh().catch(() => {})
  }, day - shifted() % day)
}
