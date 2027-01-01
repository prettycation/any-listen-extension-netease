import pkg from './package.json' with { type: 'json' }

const commands = {
  toggleLike: 'Toggle NetEase like',
  login: 'Enter NetEase cookie',
  qrLogin: 'Save QR code and sign in',
  logout: 'Sign out locally',
}

export default {
  id: 'netease-library',
  name: 'NetEase Library',
  description: pkg.description,
  version: pkg.version,
  author: pkg.author,
  homepage: pkg.homepage,
  license: pkg.license,
  target_engine: '1.3.1',
  categories: [], tags: [],
  grant: ['internet', 'player'],
  contributes: {
    settings: [{
      field: 'scrobble', type: 'boolean', default: false, name: 'Sync listening history',
      description: 'Send the NetEase track ID and elapsed seconds after 30 seconds of playback',
    }],
    resource: [{ id: 'wy', name: 'NetEase', resource: ['songlist', 'musicSearch', 'songlistSearch'] }],
    commands: Object.entries(commands).map(([command, name]) => ({ command, name, description: name })),
  },
}
