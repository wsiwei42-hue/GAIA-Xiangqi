/* GAIA Xiangqi - small UCI client for the Pikafish worker.
 * This module deliberately does not move pieces; the UI must require user confirmation.
 */
export function createPikafishClient({
  workerUrl,
  jsUrl,
  wasmUrl,
  netUrl,
  onStatus = () => {},
  onInfo = () => {},
  onBestMove = () => {},
  onError = () => {}
}) {
  const worker = new Worker(workerUrl);
  let ready = false;
  let closed = false;

  worker.addEventListener("message", ({ data }) => {
    switch (data?.type) {
      case "net-progress":
        onStatus({ state: "downloading-net", loaded: data.loaded, total: data.total });
        break;
      case "net-loaded":
        onStatus({ state: "net-loaded", bytes: data.bytes });
        break;
      case "ready":
        ready = true;
        onStatus({ state: "ready" });
        worker.postMessage({ type: "command", command: "uci" });
        worker.postMessage({ type: "command", command: "isready" });
        break;
      case "line": {
        const line = String(data.line || "");
        if (line.startsWith("info ")) onInfo(line);
        if (line.startsWith("bestmove ")) onBestMove(line);
        if (line === "uciok") onStatus({ state: "uci-ready" });
        if (line === "readyok") onStatus({ state: "ready-ok" });
        break;
      }
      case "stderr":
        onStatus({ state: "engine-log", message: data.line });
        break;
      case "error":
        onError(data.error || "未知引擎错误");
        onStatus({ state: "error", message: data.error });
        break;
    }
  });

  worker.addEventListener("error", (event) => onError(event.message || "Worker 运行错误"));

  worker.postMessage({ type: "init", jsUrl, wasmUrl, netUrl });

  return {
    get ready() { return ready; },
    command(command) {
      if (closed) throw new Error("引擎客户端已关闭");
      if (!ready) throw new Error("引擎尚未就绪");
      worker.postMessage({ type: "command", command: String(command) });
    },
    setThreads(count = 2) {
      const n = Math.max(1, Math.min(4, Number(count) || 1));
      this.command(`setoption name Threads value ${n}`);
    },
    analyzeFen(fen, depth = 16) {
      if (!fen || typeof fen !== "string") throw new Error("FEN 不能为空");
      this.command("stop");
      this.command(`position fen ${fen}`);
      this.command(`go depth ${Math.max(1, Math.min(30, Number(depth) || 16))}`);
    },
    analyzeStartPosition(depth = 16) {
      this.command("stop");
      this.command("position startpos");
      this.command(`go depth ${Math.max(1, Math.min(30, Number(depth) || 16))}`);
    },
    stop() { if (ready) this.command("stop"); },
    close() { closed = true; worker.terminate(); }
  };
}
