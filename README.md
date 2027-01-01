# NetEase Cloud Music for Any Listen

Browse daily recommendations, playlists and search results from your NetEase account in [Any Listen Web](https://github.com/any-listen/any-listen). This extension targets a single-user Docker deployment and extension engine 1.3.1.

**Development preview.** The implementation is under review in [stacked pull requests](https://github.com/prettycation/any-listen-extension-netease/pulls). For the complete preview, check out `feat/daily-refresh` before building. The default branch starts with documentation and the license.

## Build and install

Use Node.js 22.18 or later and npm. From the project directory, run

```sh
npm ci
npm test
npm run build
```

Import `build/netease-library_v0.1.0.alix` in the Any Listen extension manager. Each development build uses a fresh signing key. An update may require reinstalling the extension.

Copy `compose.netease.yaml` next to the existing Any Listen Compose file. Set `FOLIUM_NETEASE_VERSION` to a trusted image tag for a reproducible deployment. The default is `latest`.

```sh
docker compose -f compose.yaml -f compose.netease.yaml up -d
```

The extension connects to the [Folium NetEase API](https://github.com/irtrdr/folium-netease) at `http://netease-api:3000`. Both containers must share a network. Keep port 3000 private.

## Sign in

Open the extension commands and choose **Enter NetEase cookie**. Supply only `MUSIC_U=...`. If your client supports saving files, you can also choose **Save QR code and sign in**, scan the saved image and select **Check** after confirming on your phone.

The extension stores the session in plain text. Restrict access to the Web client, use HTTPS and protect the data volume and its backups. Never post cookies or QR codes in issues. **Sign out locally** removes the saved session.

## Browse your library

Select **NetEase** in online playlists. Use the sort menu to switch between your library, **Past daily picks**, **Recommended playlists** and **Charts**.

- **Daily picks** refresh at 06:00 Beijing time (UTC+8) while the extension is running with timer support. The first visit after a restart or failed refresh loads the list on demand. Reopen the view to see changes. Local copies remain snapshots.
- **Past daily picks** lists dates available to your account. The extension keeps no local archive.
- **Personal FM** loads a batch on each visit. **Heartbeat Mode** requires a liked track.
- Search playlists by name or use `artist:Name` and `album:Title`. Track search accepts ordinary keywords.
- **My cloud** displays metadata. Private uploads may have no matching public track.

Playback requires a separately configured provider that supports `wy` and the original NetEase track ID. This extension supplies metadata only. Access depends on your account and provider.

## Account changes

**Toggle NetEase like** asks for confirmation and checks the result. Local favorites stay separate. **Sync listening history** is off by default. When enabled, it sends the track ID and elapsed seconds once after 30 seconds of measured playback. Failed reports are never retried.

Tests use mock services. Live account access, Docker integration and playback still need end-to-end verification.

## Contributing

Use English for issues, pull requests and commit messages. Follow Conventional Commits. All changes to `main` require a pull request. Only squash and rebase merges are enabled.

## License

Copyright prettycation. Distributed under the [GNU Affero General Public License, version 3 only](LICENSE), following the Folium NetEase reference project. The API container and Any Listen are separate projects with their own license terms.
