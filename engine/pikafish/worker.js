/* GAIA Xiangqi - Pikafish Web Worker adapter
 * Based on the upstream pikafish-wasm v0.1.0 worker protocol.
 * The host page must be cross-origin isolated for pthreads.
 */
let sendCommand = null;
let initialized = false;

function post(type, extra = {}) {
  self.postMessage({ type, ...extra });
}

async function fetchNet(url) {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) throw new Error(`NNUE download failed: HTTP ${response.status}`);
  const total = Number(response.headers.get("content-length")) || 0;
  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    post("net-progress", { loaded: bytes.byteLength, total: total || bytes.byteLength });
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    post("net-progress", { loaded, total });
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

self.addEventListener("message", async ({ data }) => {
  if (data?.type === "init") {
    if (initialized) return;
    try {
      if (typeof data.jsUrl !== "string" || typeof data.wasmUrl !== "string" || typeof data.netUrl !== "string") {
        throw new Error("初始化参数缺失：需要 jsUrl、wasmUrl、netUrl");
      }
      if (typeof crossOriginIsolated !== "undefined" && !crossOriginIsolated) {
        throw new Error("当前页面未启用跨源隔离，Pikafish 多线程无法启动。请检查 COOP/COEP 响应头。");
      }

      const netPromise = fetchNet(data.netUrl);
      importScripts(data.jsUrl);
      if (typeof self.Pikafish !== "function") throw new Error("未找到 Pikafish WASM 模块工厂");

      const module = await self.Pikafish({
        locateFile: (file) => file.endsWith(".wasm") ? data.wasmUrl : file,
        mainScriptUrlOrBlob: data.jsUrl,
        print: (line) => post("line", { line: String(line) }),
        printErr: (line) => post("stderr", { line: String(line) })
      });

      const net = await netPromise;
      module.FS.writeFile("/pikafish.nnue", net);
      post("net-loaded", { bytes: net.byteLength });

      const initialize = module.cwrap("pikafish_initialize", null, []);
      sendCommand = module.cwrap("pikafish_command", null, ["string"]);
      initialize();
      initialized = true;
      post("ready");
    } catch (error) {
      post("error", { error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  if (data?.type === "command" && typeof data.command === "string") {
    if (!initialized || !sendCommand) {
      post("error", { error: "引擎尚未就绪，不能发送 UCI 指令" });
      return;
    }
    sendCommand(data.command);
  }
});
