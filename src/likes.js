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
    const initial = await account.session()
    const liked = async ({ get, uid }) => (await get('/likelist', { uid })).ids.some(n => String(n) === id)
    const add = !await liked(initial)
    const action = add ? 'Like' : 'Unlike'
    const choice = await host.app.showMessage(action + ' “' + name + '”?', {
      modal: true, buttons: [{ text: 'Cancel' }, { text: action }],
    })
    if (choice !== 1) return
    const active = await account.session()
    if (active.uid !== initial.uid) throw Error('Account changed. Try again.')
    if (await liked(active) === add) return host.app.showMessage('Already updated on NetEase.')
    await active.get('/like', { id, like: String(add) })
    if (await liked(active) !== add) throw Error('Change unconfirmed. Check Liked songs again later.')
    await host.app.showMessage('Updated. Reopen Liked songs to see the change.')
  }
}
