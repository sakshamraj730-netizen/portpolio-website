// Keep large, open-ended MP4 transfers from stalling the shared HTTP/2 connection.
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || request.destination !== "video" ||
      url.origin !== self.location.origin || !/^\/videos\/web\/[\w-]+\.mp4$/.test(url.pathname)) return;
  const range = /^bytes=(\d+)-$/.exec(request.headers.get("range") || "");
  if (range) event.respondWith(streamVideo(request, Number(range[1])));
});

async function streamVideo(request, start) {
  let canceled = false;
  const size = 128 * 1024;
  let offset = start;
  const chunk = end => fetch(request.url, {
    headers: { Range: `bytes=${offset}-${end}` },
    cache: "no-store"
  });
  let first;
  try {
    first = await chunk(start + size - 1);
  } catch {
    return fetch(request);
  }
  const info = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(first.headers.get("Content-Range"));
  if (first.status !== 206 || !info || Number(info[1]) !== start) return fetch(request);
  const total = Number(info[3]);
  const headers = new Headers(first.headers);
  headers.set("Content-Range", `bytes ${start}-${total - 1}/${total}`);
  headers.set("Content-Length", String(total - start));
  const body = new ReadableStream({
    async pull(out) {
      const end = Math.min(total - 1, offset + size - 1);
      const part = offset === start ? first : await chunk(end);
      if (part.status !== 206 || part.headers.get("Content-Range") !== `bytes ${offset}-${end}/${total}` ||
          part.headers.get("ETag") !== headers.get("ETag")) throw new Error("Video range changed");
      const bytes = new Uint8Array(await part.arrayBuffer());
      if (canceled) return;
      if (bytes.length !== end - offset + 1) throw new Error("Incomplete video range");
      offset += bytes.length;
      out.enqueue(bytes);
      if (offset === total) out.close();
    },
    // Finish the one bounded read already in flight when pausing or seeking.
    cancel() { canceled = true; }
  });
  return new Response(body, { status: 206, headers });
}
