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
  await assert.rejects(get('/recommend/songs'), /sign in again/)
  await account.commands.logout()
  await assert.rejects(account.session(), /Run the/)
})
