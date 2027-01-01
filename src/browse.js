import { t } from './i18n.js'
import { playlist, tracks } from './library.js'

export const browse = {
  sorts: [{ id: 'recommended', get name() { return t('推荐歌单') } }, { id: 'charts', get name() { return t('排行榜') } }],
  items: [{ id: 'cloud', get name() { return t('音乐云盘') } }],
  async browse({ get, page, sort }) {
    const lists = sort === 'charts'
      ? (await get('/toplist')).list
      : (await get('/recommend/resource')).recommend
    return page.slice(lists.map(playlist))
  },
  async detail({ id, name, get, page }) {
    if (id !== 'cloud') return
    const { offset, limit, result } = page
    const r = await get('/user/cloud', { offset, limit })
    const songs = r.data.map(item => {
      const s = item.simpleSong
      return {
        ...s, id: s?.id ?? item.songId, name: s?.name || item.songName || item.fileName,
        al: s?.al ?? { name: item.album }, ar: s?.ar ?? [{ name: item.artist }],
      }
    })
    const list = tracks(songs)
    for (const track of list) track.meta.neteaseCloud = true
    return { ...result(list, r.count ?? offset + songs.length + Number(!!r.hasMore)),
      info: { name, desc: t('仅显示歌曲信息，私人上传的歌曲可能无法播放。') } }
  },
}
