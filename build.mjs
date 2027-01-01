import { createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto'

const release = process.argv.includes('--release')
if (release) process.argv.splice(process.argv.indexOf('--release'), 1)
if (release && !process.env.RELEASE_SIGNING_KEY) throw Error('Missing RELEASE_SIGNING_KEY')
const privateKey = release
  ? createPrivateKey(process.env.RELEASE_SIGNING_KEY)
  : generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey
delete process.env.RELEASE_SIGNING_KEY
process.env.PRI_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' })
process.env.PUB_KEY = createPublicKey(privateKey).export({ type: 'spki', format: 'pem' })
process.argv.push('--build')
await import('./node_modules/@any-listen/extension-kit/dist/bin.js')
