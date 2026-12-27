# GAIA Xiangqi — Pikafish integration status

## Current status

- The V0.4 engine-integration kit is stored in this repository as a ZIP archive.
- The kit is a scaffold; it does not contain the runtime engine assets.
- The required runtime assets are `pikafish.js`, `pikafish.wasm`, and `pikafish.nnue` from one matching browser build.
- No claim is made that the engine is currently running in GAIA.

## Next engineering steps

1. Verify the upstream browser build, version, checksums, and NNUE license.
2. Inspect and adapt the V0.4 worker/controller to the exact upstream API.
3. Add a reproducible build/download workflow and retain the engine assets outside the Cloudflare Pages source bundle if size limits require it.
4. Test engine startup, UCI output, legal Xiangqi moves, opponent-response prediction, and iPhone Safari memory/performance.
5. Deploy to a separate preview URL. Keep the existing V0.3 deployment unchanged until the preview passes tests.

## Safety and licensing

Use the NNUE weights only in accordance with their accompanying license. Do not use the analysis feature to cheat in online or organized games.
