# NetEase Cloud Music for Any Listen

<img src="resources/icon.png" width="96" alt="NetEase library icon">

Browse daily recommendations, playlists and search results from your NetEase account in [Any Listen Web](https://github.com/any-listen/any-listen). This extension targets a single-user Docker deployment and extension engine 1.3.1.

## Build and install

Use Node.js 22.18 or later and npm. From the project directory, run

```sh
npm ci
npm test
npm run build
```

With dependencies installed, run `make check` for tests and packaging, or run `make test` and `make build` separately.

Import `build/netease-library_v0.1.0.alix` in the Any Listen extension manager. Each development build uses a fresh signing key. An update may require reinstalling the extension.

## Docker on a single-user server

Use the official Any Listen Web image and a private Folium API. Keep the two Compose files together. Create a private `.env` file containing `LOGIN_PWD=<a unique random password>` and restrict its permissions to the server operator.

```sh
docker compose -f compose.yaml -f compose.netease.yaml up -d
```

Web listens on the host at `127.0.0.1:9500`. Use an SSH tunnel or a local HTTPS reverse proxy. The named volume holds server data. Defaults are Web 0.13.0 and API 1.0.0. Override with `ANY_LISTEN_VERSION` and `FOLIUM_NETEASE_VERSION` after checking compatibility.

To reuse an existing API, run only `compose.yaml` and attach Web to a network shared with the API under the DNS alias `netease-api`. Prefer a dedicated shared network to avoid granting access to unrelated services. Keep Web on its default network for outbound access. Verify DNS and HTTP from Web before signing in.

## Packages

Pull requests test and package the extension and check HTTP connectivity in Docker. Download the extension artifact from the workflow run, verify it with `sha256sum -c SHA256SUMS` in the extracted directory and import the ALIX file manually.

A stable tag matching the package version (for example `v0.1.0`) on a commit reachable from main publishes a GitHub Release and a GHCR image at `ghcr.io/prettycation/any-listen-extension-netease:<tag>`. The image contains only the same files under `/extension`. It has no entry point. Use the release download for normal installations. Package visibility is managed separately in GitHub Packages. Release builds require the repository secret `RELEASE_SIGNING_KEY` (a persistent RSA private key in PEM format). Keep the same key for updates. Never commit it.

Each release includes the 512 × 512 PNG icon as a standalone asset and inside the ALIX package. The release image contains the same files and checksums. Each release also includes the optional qr.mjs helper, both Compose files and a `version.json` feed for the [Any Listen extension store](https://github.com/any-listen/any-listen-extension-store). After verifying the first stable release, maintainers can submit `store/netease-library/meta.json` as `extensions/netease-library/meta.json` upstream. This project is not yet listed. Installing the extension does not provision its API. Existing Web operators only need the API Compose file if the required endpoint is missing.

The extension connects to the [Folium NetEase API](https://github.com/irtrdr/folium-netease) at `http://netease-api:3000`. Both containers must share a network. Keep port 3000 private.

## Sign in

The extension follows the language selected in Any Listen and includes Simplified Chinese and English translations. Type a half-width `>` in the Web search box and click a command result.

### SSH preview

Run `node qr.mjs my-server` on your own computer with your SSH alias. The helper uses SSH and Docker access to the Web container publishing port 9500. Wait for SSH to connect, then search for `> SSH` in Any Listen and choose the QR command. Open the one-time localhost link printed in your terminal within one minute. Scan with the NetEase app, confirm on your phone and select **Check** in Web.

The helper waits two minutes for a fresh image. It reads only the preview file from the default Web storage path and serves it on loopback. Keep the link private. The extension removes the temporary preview when the dialog finishes. A crash can leave an expired preview on the data volume.

### Other login options

Search for `> QR` and choose **Save QR code and sign in** to save a PNG to an allowed server path. Scan promptly and remove the file afterward. Alternatively choose **Enter NetEase cookie** and supply only `MUSIC_U=...`.

The extension stores the session in plain text. Restrict access to the Web client, use HTTPS and protect the data volume and its backups. Never post cookies or QR codes in issues. **Sign out locally** removes the saved session.

## Browse your library

Select **NetEase** in online playlists. Use the sort menu to switch between your library, **Past daily picks**, **Recommended playlists** and **Charts**.

- **Daily picks** refresh at 06:00 Beijing time (UTC+8) while the extension is running with timer support. Startup, sign-in and opening the list reuse today's saved picks or fetch them if missing. Reopen the view to see changes.
- **Past daily picks** combines archived dates and NetEase history. Saved lists remain available when the history API is offline. Dates missed while the server was off may only have a preview from NetEase. History previews never overwrite daily snapshots.

### Archive storage

Each successful daily fetch saves track metadata in `daily-<userId>-YYYY-MM-DD.json` in extension storage. Keep the Any Listen data volume across restarts. Signing out retains these files for the same account. They contain personal listening recommendations in plain text, without audio or credentials. There is no automatic expiry. To clear an archive, stop the service and remove only the corresponding account's daily files. A failed write leaves the current list in memory.

### Other features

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
