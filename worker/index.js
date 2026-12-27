const NNUE_URL = "https://github.com/brianhliou/pikafish-wasm/releases/download/v0.1.0/pikafish.nnue";
const NNUE_BYTES = 50706378;

function isolationHeaders(source) {
  const headers = new Headers(source || {});
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "require-corp");
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

async function serveNet(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: isolationHeaders({ Allow: "GET, HEAD" })
    });
  }

  const upstreamHeaders = new Headers();
  const range = request.headers.get("Range");
  if (range) upstreamHeaders.set("Range", range);

  try {
    const upstream = await fetch(NNUE_URL, {
      method: request.method,
      headers: upstreamHeaders,
      redirect: "follow"
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new Response("Pikafish NNUE upstream unavailable", {
        status: 502,
        headers: isolationHeaders()
      });
    }

    const headers = isolationHeaders({
      "Content-Type": "application/octet-stream",
      "Cache-Control": "public, max-age=86400",
      "Accept-Ranges": "bytes"
    });

    for (const name of ["Content-Length", "Content-Range", "ETag", "Last-Modified", "Accept-Ranges"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }

    const length = Number(headers.get("Content-Length")) || 0;
    if (!range && request.method === "GET" && length && length !== NNUE_BYTES) {
      return new Response("Unexpected NNUE asset size; refusing to serve it.", {
        status: 502,
        headers
      });
    }

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers
    });
  } catch {
    return new Response("Unable to fetch Pikafish NNUE asset", {
      status: 502,
      headers: isolationHeaders()
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/engine/pikafish/pikafish.nnue") {
      return serveNet(request);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const headers = isolationHeaders(assetResponse.headers);
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers
    });
  }
};
