import { createAccount } from './account.js'

const host = require('any-listen')
const account = createAccount(host)
for (const [id, handler] of Object.entries(account.commands)) {
  void host.command.registerCommand(id, handler)
}
