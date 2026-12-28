// Leave room beneath Vercel's default request/response ceiling, including JSON escaping.
export const MAX_PAYLOAD_BYTES = 4_000_000;

export function json(data, status = 200, headers = {}) {
  let body = JSON.stringify(data);
  if (Buffer.byteLength(body) > MAX_PAYLOAD_BYTES) {
    status = 413;
    body = JSON.stringify({ error: 'The sheet export is too large. Use a smaller sheet or CSV export (under 4 MB).' });
  }
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

export async function readLimitedBody(request) {
  if (Number(request.headers.get('content-length')) > MAX_PAYLOAD_BYTES) throw new RangeError('Upload exceeds 4 MB.');
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader();
  const chunks = []; let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_PAYLOAD_BYTES) {
        await reader.cancel();
        throw new RangeError('Upload exceeds 4 MB.');
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}
