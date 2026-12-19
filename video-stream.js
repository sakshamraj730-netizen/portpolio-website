// Stream large MP4s in bounded byte ranges. Reads go to the project's bare
// Vercel host by default so media traffic has its own connection and can
// switch to the main origin if that connection stalls.
const CHUNK = 128 * 1024;
const TIMEOUT = 3000;
const ALT_ORIGIN = "https://plix-deploy3.vercel.app";
const sizes = new Map();
let preferred = "alt";

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || request.destination !== "video" ||
      url.origin !== self.location.origin || !/^\/videos\/web\/[\w-]+\.mp4$/.test(url.pathname)) return;
  const match = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") || "");
  if (!match && request.headers.get("range")) return;
  const start = match ? Number(match[1]) : 0;
  const requestedEnd = match && match[2] ? Number(match[2]) : null;
  const partial = !!match;
  event.respondWith(streamVideo(url, start, requestedEnd, partial));
});

function otherHost(host) {
  return host === "alt" ? "primary" : "alt";
}

function hostUrl(pageUrl, host) {
  return new URL(pageUrl.pathname + pageUrl.search, host === "alt" ? ALT_ORIGIN : location.origin);
}

async function remoteSize(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { method: "HEAD", cache: "no-store", signal: controller.signal });
    const length = Number(res.headers.get("content-length"));
    if (res.status !== 200 || !Number.isFinite(length) || length <= 0) throw new Error("Missing video size");
    return length;
  } finally {
    clearTimeout(timer);
  }
}

async function readRange(url, start, end) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      headers: { Range: `bytes=${start}-${end}` },
      cache: "no-store",
      signal: controller.signal
    });
    if (res.status !== 206) throw new Error(`Range request failed (${res.status})`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    return { res, bytes };
  } finally {
    clearTimeout(timer);
  }
}

async function loadChunk(pageUrl, offset, knownTotal, limit, canceled) {
  const key = pageUrl.pathname + pageUrl.search;
  let total = knownTotal;
  let host = preferred;
  let lastError;
  for (let attempt = 0; attempt < 6; attempt++) {
    if (canceled()) return null;
    try {
      const url = hostUrl(pageUrl, host);
      if (host === "alt" && !total) {
        total = await remoteSize(url);
        sizes.set(key, total);
      }
      let end = offset + CHUNK - 1;
      if (total) end = Math.min(end, total - 1);
      if (limit != null) end = Math.min(end, limit);
      if (end < offset) throw new Error("Range outside video");
      const { res, bytes } = await readRange(url, offset, end);
      if (host === "primary") {
        const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(res.headers.get("content-range") || "");
        if (!m) throw new Error("Missing Content-Range");
        const actualStart = Number(m[1]);
        const actualEnd = Number(m[2]);
        total = Number(m[3]);
        if (actualStart !== offset || bytes.length !== actualEnd - actualStart + 1) {
          throw new Error("Unexpected video range");
        }
        sizes.set(key, total);
        preferred = "primary";
        return { bytes, total };
      }
      if (bytes.length !== end - offset + 1) throw new Error("Incomplete video range");
      preferred = "alt";
      return { bytes, total };
    } catch (error) {
      lastError = error;
      host = otherHost(host);
      preferred = host;
    }
  }
  throw lastError || new Error("Video unavailable");
}

async function streamVideo(pageUrl, start, requestedEnd, partial) {
  const key = pageUrl.pathname + pageUrl.search;
  let canceled = false;
  const isCanceled = () => canceled;
  try {
    let first = await loadChunk(pageUrl, start, sizes.get(key) || null, requestedEnd, isCanceled);
    if (!first) return new Response(null, { status: 499 });
    const total = first.total;
    if (start >= total) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    }
    const rangeEnd = requestedEnd == null ? total - 1 : Math.min(total - 1, requestedEnd);
    let offset = start;
    let ready = first.bytes;
    const headers = new Headers({
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Content-Length": String(rangeEnd - start + 1),
      "Cache-Control": "no-store"
    });
    if (partial) headers.set("Content-Range", `bytes ${start}-${rangeEnd}/${total}`);
    const body = new ReadableStream({
      async pull(controller) {
        if (canceled) return;
        if (!ready) {
          if (offset > rangeEnd) { controller.close(); return; }
          const next = await loadChunk(pageUrl, offset, total, rangeEnd, isCanceled);
          if (canceled) return;
          if (!next) { controller.error(new Error("Video stream cancelled")); return; }
          ready = next.bytes;
        }
        const remaining = rangeEnd + 1 - offset;
        const out = ready.length > remaining ? ready.subarray(0, remaining) : ready;
        ready = null;
        offset += out.length;
        controller.enqueue(out);
        if (offset > rangeEnd) controller.close();
      },
      cancel() { canceled = true; }
    });
    return new Response(body, { status: partial ? 206 : 200, headers });
  } catch (error) {
    return Response.error();
  }
}
