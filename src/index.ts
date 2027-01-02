import { setTranslator } from './i18n.js'
import { scheduleDaily } from './daily.js'
import { registerHistory } from './history.js'
import { browse } from './browse.js'
import { toggleLike } from './likes.js'
import { discovery, searches } from './discovery.js'
import { library } from './library.js'
import { createAccount } from './account.js'

const host = require('any-listen')
setTranslator((key, values) => host.t(key, values))
const refresh = () => resources.songlistDetail({ id: 'daily' })
const account = createAccount(host, refresh)
void registerHistory(host, account)
const resources = library(account, [discovery, browse], host.storage)
void refresh().catch(() => {})
scheduleDaily(refresh)
host.registerResourceAction({ ...resources, ...searches(account) })
for (const [id, handler] of Object.entries({ ...account.commands, toggleLike: toggleLike(host, account) })) {
  void host.command.registerCommand(id, handler)
}
