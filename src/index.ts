import { library } from './library.js'
import { createAccount } from './account.js'

const host = require('any-listen')
const account = createAccount(host)
host.registerResourceAction(library(account))
for (const [id, handler] of Object.entries(account.commands)) {
  void host.command.registerCommand(id, handler)
}
