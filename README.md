**English** | [Português (Brasil)](README.pt-BR.md)

# stremio-video (fork)

A fork of [stremio-video](https://github.com/Stremio/stremio-video), the player layer used by the [stremio-web fork](https://github.com/batatinhafcbatatinha-pixel/stremio-web).

## Changes

- Live HLS channels play directly, without going through the server's converter.
- With the mpv desktop shell, streams go straight to mpv, skipping the HLS converter.
- With the mpv shell, a `frameStep` command steps one frame forward or back.
- Errors from Samsung's AVPlay player (Tizen) reach the app instead of failing silently.
- On TVs, the audio and subtitle track list comes from the streaming server in use.

## Legal

Unofficial project, not affiliated with Stremio or Smart Code.

## License

MIT, same as the original.

## Credits

- [Stremio / Smart Code](https://github.com/Stremio/stremio-video)
