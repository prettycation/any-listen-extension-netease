export function pagination({ page = 1, limit = 30 }) {
  limit = Math.max(1, Math.min(limit, 200))
  const offset = (page - 1) * limit
  const result = (list, total) => ({ page, limit, total, list })
  return { offset, limit, result, slice: list => result(list.slice(offset, offset + limit), list.length) }
}

export function tracks(songs) {
  return songs.filter(s => s?.name && /^[1-9]\d*$/.test(s.id)).map(s => {
    const musicId = String(s.id)
    const sec = Math.floor((s.dt ?? s.duration ?? 0) / 1000)
    const album = s.al ?? s.album
    return {
      id: 'wy_' + musicId, isLocal: false, name: s.name,
      singer: (s.ar ?? s.artists ?? []).map(a => a.name).join(', '),
      interval: sec ? Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : null,
      meta: { source: 'wy', musicId, qualitys: {}, albumName: album?.name ?? '', picUrl: album?.picUrl },
    }
  })
}

export function playlist(p) {
  return { id: String(p.id), name: p.name, author: p.creator?.nickname, img: p.coverImgUrl ?? p.picUrl }
}

export function library(account, features = []) {
  const pending = new Map()
  const shortcuts = [{ id: 'daily', name: 'Daily picks' }, { id: 'likes', name: 'Liked songs' },
    ...features.flatMap(f => f.items ?? [])]
  return {
    songlistSorts: async () => [{ id: 'mine', name: 'My NetEase' }, ...features.flatMap(f => f.sorts ?? [])],
    songlistTags: async () => ({ tags: [], hotTags: [] }),
    async songlist(params) {
      const { uid, get } = await account.session()
      const feature = features.find(f => f.sorts?.some(s => s.id === params.sort))
      if (feature) return feature.browse({ get, page: pagination(params), sort: params.sort })
      const lists = [...shortcuts]
      let offset = 0
      while (true) {
        const res = await get('/user/playlist', { uid, offset, limit: 100 })
        for (const p of res.playlist) {
          if (p.specialType === 5 && p.userId === uid) continue
          lists.push({ ...playlist(p), name: (p.userId === uid ? 'Created · ' : 'Saved · ') + p.name })
        }
        if (!res.more || !res.playlist.length) break
        offset += res.playlist.length
      }
      return pagination(params).slice(lists)
    },
    async songlistDetail(params) {
      const { id } = params
      const { uid, get } = await account.session()
      const page = pagination(params)
      const { offset, limit, result, slice } = page
      let name = shortcuts.find(s => s.id === id)?.name
      let data
      if (id === 'daily') {
        // Let the upstream account determine rollover. Only coalesce in-flight requests.
        if (!pending.has(uid)) {
          pending.set(uid, Promise.resolve(get('/recommend/songs')).finally(() => pending.delete(uid)))
        }
        const res = await pending.get(uid)
        data = slice(tracks(res.data?.dailySongs ?? res.recommend))
      } else if (id === 'likes') {
        const { ids } = await get('/likelist', { uid })
        const selected = ids.slice(offset, offset + limit)
        const songs = selected.length ? (await get('/song/detail', { ids: selected.join(',') })).songs : []
        const map = new Map(songs.map(s => [String(s.id), s]))
        data = result(tracks(selected.map(i => map.get(String(i)))), ids.length)
      } else if (/^\d+$/.test(id)) {
        const { playlist: p } = await get('/playlist/detail', { id })
        name = p.name
        const { songs } = await get('/playlist/track/all', { id, offset, limit })
        data = result(tracks(songs), p.trackCount)
      } else {
        for (const feature of features) {
          const match = await feature.detail?.({ id, uid, get, page, name })
          if (match) return match
        }
        throw Error('Unknown playlist')
      }
      return { ...data, info: { name } }
    },
  }
}
