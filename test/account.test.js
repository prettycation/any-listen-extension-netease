import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccount } from '../src/account.js'

test('validate before storing, restore session and clear it', async () => {
  let value
  const host = {
    app: { showInputDialog: () => 'a=b; MUSIC_U=test; Path=/', showMessage() {} },
    storage: {
      fileExists: () => !!value, readFile: () => value,
      writeFile: (_, v) => { value = v }, removeFile: () => { value = null },
    },
    request(url, opts) {
      assert.equal(opts.headers.Cookie, 'MUSIC_U=test')
      assert.equal(opts.query.cookie, undefined)
      return { statusCode: 200, body: url.endsWith('/login/status')
        ? { data: { profile: { userId: 7 } } } : { code: 301 } }
    },
  }
  await createAccount(host).commands.login()
  const account = createAccount(host)
  const { uid, get } = await account.session()
  assert.equal(uid, 7)
  await assert.rejects(get('/recommend/songs'), /重新登录/)
  await account.commands.logout()
  await assert.rejects(account.session(), /请先/)
})

test('QR sign-in requests a fresh key after selection and respects the complete Web path', async () => {
  const calls = []
  const account = createAccount({
    app: {
      showSaveDialog: () => { calls.push('save'); return '/qr/custom.png' },
      writeSaveDialogFile: (...args) => calls.push(args),
      showMessage: () => 1,
    },
    request(url) {
      calls.push(new URL(url).pathname)
      return { statusCode: 200, body: { data: { unikey: 'mock', qrimg: 'data:image/png;base64,dGVzdA==' } } }
    },
  })
  await account.commands.qrLogin()
  assert.deepEqual(calls, ['save', '/login/qr/key', '/login/qr/create', ['/qr/custom.png', '', 'dGVzdA==', 'base64']])
})

test('SSH preview is removed on cancellation and expiry', async () => {
  const files = new Map()
  for (const choice of [1, 0]) {
    const account = createAccount({
      app: { showMessage() {
        assert.ok(files.has('qr-preview.json'))
        return choice
      } },
      storage: { writeFile: (k, v) => files.set(k, v), removeFile: k => files.delete(k) },
      request(url) {
        return { statusCode: 200, body: url.endsWith('/check') ? { code: 800 }
          : { data: { unikey: 'mock', qrimg: 'data:image/png;base64,dGVzdA==' } } }
      },
    })
    if (choice) await account.commands.qrSsh()
    else await assert.rejects(account.commands.qrSsh(), /过期/)
    assert.equal(files.size, 0)
  }
})
