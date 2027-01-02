const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date)
const validSong = song => typeof song?.name === 'string' && song.name && /^[1-9]\d*$/.test(song.id)

// Store only fields used by the library. Never serialize a response or session.
function snapshot(song) {
  const album = song.al ?? song.album
  return {
    id: song.id, name: song.name, dt: song.dt ?? song.duration,
    ar: (song.ar ?? song.artists ?? []).map(a => ({ name: a.name })),
    al: { name: album?.name, picUrl: album?.picUrl },
  }
}

export function archive(storage, uid) {
  if (!storage || !/^[1-9]\d*$/.test(uid)) return
  const prefix = 'daily-' + uid + '-'
  const file = date => prefix + date + '.json'
  return {
    async dates() {
      try {
        return (await storage.listFiles()).filter(f => f.startsWith(prefix) && f.endsWith('.json'))
          .map(f => f.slice(prefix.length, -5)).filter(validDate)
      } catch {
        return []
      }
    },
    async read(date) {
      if (!validDate(date)) return
      try {
        const songs = JSON.parse(await storage.readFile(file(date)))
        if (Array.isArray(songs) && songs.length && songs.every(validSong)) return songs
      } catch {
        // A missing or damaged snapshot can be recovered from the API.
      }
    },
    async save(date, songs) {
      try {
        const rows = songs.filter(validSong).map(snapshot)
        if (rows.length) await storage.writeFile(file(date), JSON.stringify(rows))
      } catch {
        console.warn('Could not save daily recommendations')
      }
    },
  }
}
