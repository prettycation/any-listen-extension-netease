import { generateKeyPairSync } from 'node:crypto'

// Local test builds have no persistent signing identity.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.PRI_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' })
process.env.PUB_KEY = publicKey.export({ type: 'spki', format: 'pem' })
process.argv.push('--build')
await import('./node_modules/@any-listen/extension-kit/dist/bin.js')
