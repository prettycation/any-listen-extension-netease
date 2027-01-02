import pkg from './package.json' with { type: 'json' }

const commands = {
  toggleLike: '喜欢或取消喜欢网易云歌曲',
  login: '使用网易云 Cookie 登录',
  qrSsh: '网易云扫码登录（SSH 预览）',
  qrLogin: '网易云扫码登录 (QR)',
  logout: '退出网易云登录',
}

export default {
  id: 'netease-library',
  icon: './resources/icon.png',
  name: '网易云音乐库',
  description: '浏览网易云音乐的每日推荐、歌单和搜索结果。',
  version: pkg.version,
  author: pkg.author,
  homepage: pkg.homepage,
  license: pkg.license,
  target_engine: '1.3.1',
  categories: [], tags: [],
  grant: ['internet', 'player'],
  contributes: {
    settings: [{
      field: 'scrobble', type: 'boolean', default: false, name: '同步听歌记录',
      description: '播放满 30 秒后向网易云发送歌曲 ID 和已播放秒数',
    }],
    resource: [{ id: 'wy', name: '网易云音乐', resource: ['songlist', 'musicSearch', 'songlistSearch'] }],
    commands: Object.entries(commands).map(([command, name]) => ({ command, name, description: name })),
  },
}
