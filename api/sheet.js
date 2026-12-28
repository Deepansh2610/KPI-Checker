import { json, MAX_PAYLOAD_BYTES } from '../lib/http.js';

export async function handleSheet(request) {
  if (request.method !== 'GET') return json({ error: 'Use GET to read a Google Sheet.' }, 405, { Allow: 'GET' });
  const url = new URL(request.url);
  let input;
  try { input = new URL(url.searchParams.get('url')); }
  catch { return json({ error: 'Enter a valid https://docs.google.com/spreadsheets/d/… link.' }, 400); }
  const match = input.pathname.match(/^\/spreadsheets\/d\/([a-zA-Z0-9_-]+)(?:\/|$)/);
  if (input.protocol !== 'https:' || input.hostname !== 'docs.google.com' || input.port || input.username || input.password || !match) {
    return json({ error: 'Enter a valid https://docs.google.com/spreadsheets/d/… link.' }, 400);
  }
  const hash = new URLSearchParams(input.hash.slice(1));
  const gid = input.searchParams.get('gid') || hash.get('gid') || '0';
  if (!/^\d+$/.test(gid)) return json({ error: 'The sheet tab ID is invalid.' }, 400);
  const endpoint = `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv&gid=${gid}`;
  try {
    const upstream = await fetch(endpoint, { signal: AbortSignal.timeout(15000) });
    if (!upstream.ok || !(upstream.headers.get('content-type') || '').includes('csv')) {
      await upstream.body?.cancel();
      return json({ error: 'This sheet could not be read. Enable “Anyone with the link can view”, or upload an Excel / CSV export instead.' }, 422);
    }
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let csv = '', bytes = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > MAX_PAYLOAD_BYTES) {
          await reader.cancel();
          return json({ error: 'The sheet is too large. Use a smaller sheet or CSV export (under 4 MB).' }, 413);
        }
        csv += decoder.decode(value, { stream: true });
      }
      csv += decoder.decode();
    } finally { reader.releaseLock(); }
    return json({ csv });
  } catch (error) {
    return json({ error: error.name === 'TimeoutError' ? 'The sheet took too long to respond. Please try again.' : 'Unable to reach this sheet. Check the link and sharing permissions, or upload an Excel / CSV export.' }, 422);
  }
}

export default { fetch: handleSheet };
