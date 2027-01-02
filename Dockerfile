FROM scratch
LABEL org.opencontainers.image.source="https://github.com/prettycation/any-listen-extension-netease"
COPY *.alix version.json qr.mjs *.yaml SHA256SUMS /extension/
