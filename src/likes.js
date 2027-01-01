import { t } from './i18n.js'
export async function currentTrack(player) {
  const { list, info } = await player.getPlayInfo()
  const item = list[info.index]
  const song = item?.musicInfo
  if (song?.isLocal || song?.meta?.source !== 'wy' || !/^[1-9]\d*$/.test(song.meta.musicId))
    throw Error(t('请选择一首网易云在线歌曲'))
  return { itemId: item.itemId, id: String(song.meta.musicId), name: song.name }
}

export function toggleLike(host, account) {
  return async () => {
    const { id, name } = await currentTrack(host.player)
    const initial = await account.session()
    const liked = async ({ get, uid }) => (await get('/likelist', { uid })).ids.some(n => String(n) === id)
    const add = !await liked(initial)
    const action = add ? t('喜欢') : t('取消喜欢')
    const choice = await host.app.showMessage(t('{action}《{name}》吗？', { action, name }), {
      modal: true, buttons: [{ text: t('取消') }, { text: action }],
    })
    if (choice !== 1) return
    const active = await account.session()
    if (active.uid !== initial.uid) throw Error(t('账号已切换，请重试。'))
    if (await liked(active) === add) return host.app.showMessage(t('网易云已更新。'))
    await active.get('/like', { id, like: String(add) })
    if (await liked(active) !== add) throw Error(t('暂时无法确认结果，请稍后查看「我喜欢的音乐」。'))
    await host.app.showMessage(t('已更新，重新打开「我喜欢的音乐」即可查看。'))
  }
}
