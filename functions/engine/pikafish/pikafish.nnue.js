const ASSET_URL = "https://github.com/brianhliou/pikafish-wasm/releases/download/v0.1.0/pikafish.nnue";
const EXPECTED_BYTES = 50706378;

export async function onRequest({ request }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const headers = new Headers({
    "Content-Type": "application/octet-stream",
    "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff"
  });
  const range = request.headers.get("Range");
  const upstreamHeaders = new Headers();
  if (range) upstreamHeaders.set("Range", range);

  try {
    const upstream = await fetch(ASSET_URL, {
      method: request.method,
      headers: upstreamHeaders,
      redirect: "follow"
    });
    if (!upstream.ok && upstream.status !== 206) {
      return new Response("Pikafish NNUE upstream unavailable", { status: 502 });
    }

    const size = Number(upstream.headers.get("Content-Length")) || 0;
    if (request.method === "GET" && !range && size && size !== EXPECTED_BYTES) {
      return new Response("Unexpected NNUE asset size; refusing to serve it.", { status: 502 });
    }
    for (const name of ["Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Last-Modified"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers
    });
  } catch {
    return new Response("Unable to fetch Pikafish NNUE asset", { status: 502 });
  }
}
