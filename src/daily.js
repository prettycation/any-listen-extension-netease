import { t } from './i18n.js'
const day = 86400000
// 06:00 UTC+8 is 22:00 UTC on the preceding calendar day.
const shifted = () => Date.now() + 7200000

export function dailyCache() {
  let entry, previous
  async function load({ uid, get }) {
    const cycle = Math.floor(shifted() / day)
    if (entry?.uid === uid && entry?.cycle === cycle) return entry.promise
    const promise = Promise.resolve().then(async () => {
      const res = await get('/recommend/songs')
      const songs = res.data?.dailySongs ?? res.data?.songs ?? res.recommendData?.dailySongs ?? res.songs ?? res.recommend
      if (!Array.isArray(songs) || !songs.length) throw Error(t('暂时无法获取每日推荐，请稍后重试。'))
      return songs
    })
    if (entry?.uid === uid && entry?.cycle === cycle - 1) previous = entry
    if (previous?.uid !== uid || previous?.cycle !== cycle - 1) previous = undefined
    entry = { uid, cycle, promise }
    try {
      return await promise
    } catch (error) {
      if (entry?.promise === promise) entry = undefined
      throw error
    }
  }

  load.forDate = async (date, session) => {
    const cycle = Math.floor(shifted() / day)
    const requested = Date.parse(date + 'T00:00:00Z') / day
    if (requested === cycle) return load(session)
    if (requested !== cycle - 1) return
    const saved = [entry, previous].find(e => e?.uid === session.uid && e?.cycle === requested)
    return saved?.promise.catch(() => undefined)
  }
  return load
}

export function scheduleDaily(refresh) {
  if (typeof setTimeout !== 'function') return
  setTimeout(() => {
    scheduleDaily(refresh)
    // An absent login or transient failure can be retried on the next open.
    void refresh().catch(() => {})
  }, day - shifted() % day)
}
