import { pagination, playlist, tracks } from './library.js'

export function searches(account) {
  async function search(params, type, keywords, key, map) {
    const { get } = await account.session()
    const { limit, offset, result } = pagination(params)
    const res = await get('/cloudsearch', { keywords, type, limit, offset })
    const list = res.result?.[key + 's'] ?? []
    return result(map(list), res.result?.[key + 'Count'] ?? offset + list.length)
  }
  return {
    musicSearch: p => search(p, 1, [p.name, p.artist, p.albumName].filter(Boolean).join(' '), 'song', tracks),
    songlistSearch(p) {
      const [prefix, ...rest] = p.keyword.split(/[:：]/)
      const term = rest.join(':').trim()
      if (term && prefix === 'artist') return search(p, 100, term, 'artist',
        list => list.map(a => ({ ...playlist(a), id: 'artist:' + a.id })))
      if (term && prefix === 'album') return search(p, 10, term, 'album',
        list => list.map(a => ({ ...playlist(a), id: 'album:' + a.id, author: a.artist?.name })))
      return search(p, 1000, p.keyword, 'playlist', list => list.map(playlist))
    },
  }
}

export const discovery = {
  sorts: [{ id: 'history', name: 'Past daily picks' }],
  items: [{ id: 'fm', name: 'Personal FM' }, { id: 'radar', name: 'Personal Radar' }, { id: 'heart', name: 'Heartbeat Mode' }],
  async browse({ get, page }) {
    const res = await get('/history/recommend/songs')
    const dates = res.data?.dates ?? res.dates ?? res.data
    if (!Array.isArray(dates)) throw Error('Past daily picks are unavailable. Check account permissions.')
    return page.slice(dates.map(d => d?.date ?? d).filter(d => typeof d === 'string' && d)
      .map(d => ({ id: 'history:' + d, name: 'Daily picks · ' + d })))
  },
  async detail({ id, uid, name, get, page, daily }) {
    const { limit, offset, slice, result } = page
    const full = (songs, title = name) => ({ ...slice(tracks(songs)), info: { name: title } })
    if (id.startsWith('history:')) {
      const date = id.slice(8)
      const saved = await daily.forDate(date, { uid, get })
      if (saved) return full(saved, 'Daily picks · ' + date)
      const r = await get('/history/recommend/songs/detail', { date })
      const songs = r.data?.dailySongs ?? r.data?.songs ?? r.recommendData?.dailySongs ?? r.songs
      if (!Array.isArray(songs)) throw Error('Cannot load picks for this date. Check account permissions.')
      return full(songs, 'Daily picks · ' + date)
    }
    if (/^album:\d+$/.test(id)) {
      const r = await get('/album', { id: id.slice(6) })
      return full(r.songs, r.album.name)
    }
    if (/^artist:\d+$/.test(id)) {
      const r = await get('/artist/songs', { id: id.slice(7), limit, offset, order: 'hot' })
      return { ...result(tracks(r.songs), r.total ?? offset + r.songs.length + Number(!!r.more)),
        info: { name: r.songs[0]?.ar?.find(a => String(a.id) === id.slice(7))?.name ?? 'Artist tracks' } }
    }
    if (id === 'fm') return full((await get('/personal_fm')).data)
    if (id === 'radar') {
      const r = await get('/playlist/track/all', { id: '3136952023' })
      return full(r.songs)
    }
    if (id === 'heart') {
      const { playlist } = await get('/user/playlist', { uid, limit: 100 })
      const liked = playlist.find(p => p.specialType === 5 && p.userId === uid)
      const { ids } = await get('/likelist', { uid })
      if (!liked || !ids.length) throw Error('Heartbeat Mode requires a liked playlist with at least one track')
      const r = await get('/playmode/intelligence/list', { id: ids[0], pid: liked.id })
      return full(r.data.map(item => item.songInfo))
    }
  },
}
