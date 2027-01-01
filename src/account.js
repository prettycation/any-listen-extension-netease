const file = 'session.json'
const origin = 'http://netease-api:3000'

export function createAccount({ request, storage, app }) {
  async function call(path, query = {}, cookie = '') {
    let reply
    try {
      reply = await request(origin + path, {
        query: { ...query, timestamp: Date.now() },
        headers: cookie ? { Cookie: cookie } : {},
        timeout: 15000, maxRedirect: 0,
      })
    } catch {
      throw Error('Check the netease-api container and network')
    }
    const { statusCode, body } = reply
    if ([301, 401, 403].includes(body?.code) || [401, 403].includes(statusCode))
      throw Error('Please sign in again or check account permissions')
    if (statusCode !== 200 || !body || typeof body !== 'object' ||
        (body.code && body.code !== 200 && !(path === '/login/qr/check' && [800,801,802,803].includes(body.code))))
      throw Error('NetEase request failed ' + path)
    return body
  }

  async function login(input) {
    const token = /(?:^|;\s*)MUSIC_U=([^;\s]+)/.exec(input || '')?.[1]
    if (!token) throw Error('A valid MUSIC_U cookie is required')
    const cookie = 'MUSIC_U=' + token
    const status = await call('/login/status', {}, cookie)
    const uid = (status.data ?? status).profile?.userId
    if (!uid) throw Error('Sign-in failed')
    await storage.writeFile(file, JSON.stringify({ uid, cookie }))
    await app.showMessage('Signed in to NetEase')
  }

  async function session() {
    if (!await storage.fileExists(file)) throw Error('Run the NetEase sign-in command first')
    const { uid, cookie } = JSON.parse(await storage.readFile(file))
    return { uid, get: (path, query) => call(path, query, cookie) }
  }

  async function qrLogin() {
    const key = (await call('/login/qr/key')).data?.unikey
    if (!key) throw Error('Could not create QR code')
    const png = (await call('/login/qr/create', { key, qrimg: true })).data?.qrimg
    if (!png?.startsWith('data:image/png;base64,')) throw Error('Invalid QR code')
    const dir = await app.showSaveDialog({ title: 'Save sign-in QR code', defaultFileName: 'netease-login.png' })
    if (!dir) return
    await app.writeSaveDialogFile(dir, 'netease-login.png', png.split(',')[1], 'base64')
    while (true) {
      if (await app.showMessage('Scan with NetEase and confirm on your phone, then select Check', {
        modal: true, buttons: [{ text: 'Check' }, { text: 'Cancel' }],
      }) !== 0) return
      const result = await call('/login/qr/check', { key, noCookie: true })
      if (result.code === 803) return login(result.cookie)
      if (result.code === 800) throw Error('QR code expired')
    }
  }

  return { session, commands: {
    login: async () => {
      const value = await app.showInputDialog({ title: 'NetEase Cookie (MUSIC_U=...)', password: true })
      if (value) await login(value)
    },
    qrLogin,
    logout: async () => {
      if (await storage.fileExists(file)) await storage.removeFile(file)
      await app.showMessage('Local session cleared')
    },
  } }
}
