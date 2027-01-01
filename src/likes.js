export async function currentTrack(player) {
  const { list, info } = await player.getPlayInfo()
  const item = list[info.index]
  const song = item?.musicInfo
  if (song?.isLocal || song?.meta?.source !== 'wy' || !/^[1-9]\d*$/.test(song.meta.musicId))
    throw Error('Select an online NetEase track')
  return { itemId: item.itemId, id: String(song.meta.musicId), name: song.name }
}

export function toggleLike(host, account) {
  return async () => {
    const { id, name } = await currentTrack(host.player)
    const { uid, get } = await account.session()
    const liked = async () => (await get('/likelist', { uid })).ids.some(n => String(n) === id)
    const add = !await liked()
    const action = add ? 'Like' : 'Unlike'
    const choice = await host.app.showMessage(action + ' “' + name + '”?', {
      modal: true, buttons: [{ text: 'Cancel' }, { text: action }],
    })
    if (choice !== 1) return
    if ((await account.session()).uid !== uid) throw Error('Account changed. Try again.')
    await get('/like', { id, like: String(add) })
    if (await liked() !== add) throw Error('Change unconfirmed. Check Liked songs again later.')
    await host.app.showMessage('Updated. Reopen Liked songs to see the change.')
  }
}
