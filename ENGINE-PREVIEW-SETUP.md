# GAIA Xiangqi — Pikafish integration preview

This branch is an isolated integration workspace. It does not replace the existing V0.3 deployment.

## Included
- `engine/pikafish/worker.js`: loads the pinned Emscripten module, fetches the NNUE net with progress, writes it to the in-memory FS, initializes Pikafish, and forwards UCI output.
- `engine/pikafish/client.js`: small UCI client for the page layer. It exposes analysis methods but **never moves a piece automatically**.

## Required hosted assets
The browser build is pinned to upstream `brianhliou/pikafish-wasm` release `v0.1.0`:
- `pikafish.js`
- `pikafish.wasm`
- `pikafish.nnue`

The first two assets were downloaded and SHA256-verified in GitHub Actions. The NNUE file is approximately 50.7 MB and is not included in this repository or its artifacts yet.

## Hosting requirements
The page and engine assets must be same-origin or satisfy the relevant CORS/CORP rules. Because this build uses pthreads, the HTML response must include:
```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```
Then `crossOriginIsolated` should be `true`. Safari/iOS compatibility must be tested on the actual deployed preview; successful asset download alone does not prove the engine runs.

## Example
```js
import { createPikafishClient } from "./engine/pikafish/client.js";

const engine = createPikafishClient({
  workerUrl: "/engine/pikafish/worker.js",
  jsUrl: "/engine/pikafish/pikafish.js",
  wasmUrl: "/engine/pikafish/pikafish.wasm",
  netUrl: "/engine/pikafish/pikafish.nnue",
  onStatus: console.log,
  onInfo: console.log,
  onBestMove: (line) => {
    // Display the suggested move. Require the player to confirm it.
    console.log("Suggested move:", line);
  },
  onError: console.error
});

// Once status becomes "ready", the UI can call:
// engine.setThreads(2);
// engine.analyzeFen(currentFen, 16);
```

## NNUE terms
The upstream NNUE license permits legal use and prohibits commercial use without permission. The weights must not be used for online cheating. Do not redistribute or use commercially without obtaining the required permission. This preview does not download, embed, or redistribute the NNUE weights.
