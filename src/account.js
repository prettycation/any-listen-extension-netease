import { t } from './i18n.js'
const file = 'session.json'
const origin = 'http://netease-api:3000'

export function createAccount({ request, storage, app }, onLogin) {
  async function call(path, query = {}, cookie = '') {
    let reply
    try {
      reply = await request(origin + path, {
        query: { ...query, timestamp: Date.now() },
        headers: cookie ? { Cookie: cookie } : {},
        timeout: 15000, maxRedirect: 0,
      })
    } catch {
      throw Error(t('请检查 netease-api 容器和网络连接'))
    }
    const { statusCode, body } = reply
    if ([301, 401, 403].includes(body?.code) || [401, 403].includes(statusCode))
      throw Error(t('请重新登录或检查账号权限'))
    if (statusCode !== 200 || !body || typeof body !== 'object' ||
        (body.code && body.code !== 200 && !(path === '/login/qr/check' && [800,801,802,803].includes(body.code))))
      throw Error(t('网易云请求失败 ') + path)
    return body
  }

  async function login(input) {
    const token = /(?:^|;\s*)MUSIC_U=([^;\s]+)/.exec(input || '')?.[1]
    if (!token) throw Error(t('请输入有效的 MUSIC_U Cookie'))
    const cookie = 'MUSIC_U=' + token
    const status = await call('/login/status', {}, cookie)
    const uid = (status.data ?? status).profile?.userId
    if (!uid) throw Error(t('登录失败'))
    await storage.writeFile(file, JSON.stringify({ uid, cookie }))
    if (onLogin) void onLogin().catch(() => {})
    await app.showMessage(t('已登录网易云音乐'))
  }

  async function session() {
    if (!await storage.fileExists(file)) throw Error(t('请先在搜索框输入 > 扫码 登录网易云音乐'))
    const { uid, cookie } = JSON.parse(await storage.readFile(file))
    return { uid, get: (path, query) => call(path, query, cookie) }
  }

  let scanning = false
  async function qrLogin(preview) {
    if (scanning) throw Error(t('请先完成或取消当前扫码登录'))
    scanning = true
    try {
      const path = preview ? null : await app.showSaveDialog({
        title: t('保存登录二维码'), defaultFileName: 'netease-qr.png',
      })
      if (!preview && !path) return
      await scan(path)
    } finally {
      scanning = false
    }
  }

  async function scan(path) {
    const key = (await call('/login/qr/key')).data?.unikey
    if (!key) throw Error(t('无法生成二维码'))
    const png = (await call('/login/qr/create', { key, qrimg: true })).data?.qrimg
    if (!png?.startsWith('data:image/png;base64,')) throw Error(t('二维码无效'))
    const data = png.split(',')[1]
    // Web returns the complete selected filename. An empty name writes to that path.
    if (path) await app.writeSaveDialogFile(path, '', data, 'base64')
    else await storage.writeFile('qr-preview.json', JSON.stringify({ created: Date.now(), data }))
    try {
      await check(key)
    } finally {
      if (!path) await storage.removeFile('qr-preview.json')
    }
  }

  async function check(key) {
    while (true) {
      if (await app.showMessage(t('请用网易云音乐 App 扫码，在手机上确认后点击「检查」'), {
        modal: true, buttons: [{ text: t('检查') }, { text: t('取消') }],
      }) !== 0) return
      const result = await call('/login/qr/check', { key, noCookie: true })
      if (result.code === 803) return login(result.cookie)
      if (result.code === 800) throw Error(t('二维码已过期，请重新扫码登录'))
    }
  }

  return { session, commands: {
    login: async () => {
      const value = await app.showInputDialog({ title: t('网易云 Cookie (MUSIC_U=...)'), password: true })
      if (value) await login(value)
    },
    qrLogin: () => qrLogin(false),
    qrSsh: () => qrLogin(true),
    logout: async () => {
      if (await storage.fileExists(file)) await storage.removeFile(file)
      await app.showMessage(t('已清除本地登录信息'))
    },
  } }
}
