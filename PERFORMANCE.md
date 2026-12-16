# Performance notes

## 2026-12-16 — subtitles preview on every time update

### What was slow

`withHTMLSubtitles` recomputes `extraSubtitlesPreview` (the cues within ±5 minutes of the
current time, used for live subtitle sync) on **every `time` prop event** (HTML5 `timeupdate`
fires about 4 times a second; ShellVideo once a second) and right after a track loads. It did:

```js
Object.values(cuesByTime).flat().filter(...).map(...)
```

`cuesByTime` holds one bucket per distinct cue start/end time and a cue is repeated in every
bucket it spans, so every call flattened the whole track (several thousand entries) into a new
array and scanned it, even though only the ±5 minute window can match. The work ran whether or
not anything observed the prop.

### Change

`src/withHTMLSubtitles/subtitlesPreview.js` (`getPreview`) binary-searches the first bucket at
or after the window start and stops after the window end, so it only visits the buckets that can
hold a matching cue. The output is identical to the old expression: same cues, same order,
same object shape (including a cue appearing once per bucket it spans, as before). Malformed
cues with `endTime < startTime` are handled by widening the upper bound by the track's largest
`startTime - endTime`, computed once per track and cached in a `WeakMap`.

No public API changed: same props, same values, same events.

### Results

Node v26.13.0, Windows 11, synthetic tracks built with the parser's bucketing logic, 2000 calls
per run at times spread over the track, 7 interleaved old/new runs per invocation, 3 invocations;
median reported.

| Metric | Before | After |
| --- | --- | --- |
| `setPreview` cost, 2 h movie, 1500 cues | 708 µs/call | 9.1 µs/call |
| `setPreview` cost, dense 3 h track, 4000 cues | 2207 µs/call | 24.5 µs/call |
| Heap growth per call, 1500 cues (no GC, 200 calls, result + garbage) | ~95 KiB | ~7 KiB |
| Heap growth per call, 4000 cues (no GC, 200 calls, result + garbage) | ~154 KiB | ~26 KiB |

At 4 HTML5 time updates per second that is ~2.8 ms/s (1500 cues) to ~8.8 ms/s (4000 cues) of
main-thread work and ~0.4–0.6 MiB/s of garbage removed during playback with external subtitles,
on a desktop CPU; TV CPUs (Tizen, webOS, Vidaa, Titan) are several times slower.

Method / commands:

```sh
node --test tests/                         # equivalence test vs the old expression (incl. malformed cues)
node --expose-gc bench/subtitlesPreview.cjs
```

### Looked at and not changed

- The `requestAnimationFrame` subtitle loop runs every frame, but for plain-text subtitles each
  frame is one binary search over `cuesByTime.times` and an early return when the cue index has
  not changed; not worth the risk of changing render timing.
- ShellVideo already caps `time` updates to once per second while playing.
- libass (`@stremio/libass-wasm`) is already loaded lazily with a dynamic `import()`.
- Listener cleanup on `destroy` in `withHTMLSubtitles` (video element fullscreen / PiP listeners,
  render loop, event emitter) is already in place.
- Bundle contribution of dependencies (`color`, `hls.js`, `vtt.js`, `lodash.clonedeep`, ...) was
  not measured: there is no bundler config in this repo (consumers bundle it) and `node_modules`
  is not installed here. Replacing dependencies would also risk behaviour changes for consumers.
- The browser-side render cost (DOM, canvas ASS renderer) could not be measured here without a
  browser harness; only the pure logic was benchmarked in Node.
- `npm run lint` was not run: ESLint and its plugins are not installed in this checkout; the
  changed files were syntax-checked with `node --check`.
