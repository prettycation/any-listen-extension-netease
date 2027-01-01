import { registerHistory } from './history.js'
import { browse } from './browse.js'
import { toggleLike } from './likes.js'
import { discovery, searches } from './discovery.js'
import { library } from './library.js'
import { createAccount } from './account.js'

const host = require('any-listen')
const account = createAccount(host)
void registerHistory(host, account)
host.registerResourceAction({ ...library(account, [discovery, browse]), ...searches(account) })
for (const [id, handler] of Object.entries({ ...account.commands, toggleLike: toggleLike(host, account) })) {
  void host.command.registerCommand(id, handler)
}
