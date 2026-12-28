import test from 'node:test';
import assert from 'node:assert/strict';
import sheet from '../api/sheet.js';
import workbook from '../api/workbook.js';
import { json, MAX_PAYLOAD_BYTES, readLimitedBody } from '../lib/http.js';

const deployment = 'https://team-pulse-preview.vercel.app';
const sheetRequest = (link = 'https://docs.google.com/spreadsheets/d/example/edit#gid=42') => new Request(`${deployment}/api/sheet?url=${encodeURIComponent(link)}`);

test('Vercel entrypoints expose fetch handlers with explicit method responses', async () => {
  const get = await workbook.fetch(new Request(`${deployment}/api/workbook`));
  assert.equal(get.status, 405); assert.equal(get.headers.get('allow'), 'POST');
  const post = await sheet.fetch(new Request(`${deployment}/api/sheet`, { method: 'POST' }));
  assert.equal(post.status, 405); assert.equal(post.headers.get('allow'), 'GET');
  assert.equal((await sheet.fetch(new Request(`${deployment}/api/sheet`))).status, 400);
});

test('accepts same-origin HTTPS preview, production, and custom-domain workbook requests', async () => {
  for (const origin of [deployment, 'https://team-pulse.vercel.app', 'https://kpi.example.com', 'http://localhost:3000']) {
    const result = await workbook.fetch(new Request(`${origin}/api/workbook`, { method: 'POST', headers: { Origin: origin }, body: 'invalid workbook' }));
    // Invalid workbook is rejected after passing the origin check.
    assert.equal(result.status, 422);
  }
  const crossOrigin = await workbook.fetch(new Request(`${deployment}/api/workbook`, { method: 'POST', headers: { Origin: 'https://another.example.com' }, body: 'invalid' }));
  assert.equal(crossOrigin.status, 403);
});

test('reads CSV through the serverless handler and preserves the selected Google Sheet tab', async t => {
  const csv = 'Date,Company/Project,Task Type,Task,URL to task,Completed,Notes\n12/18/2026,Project,Maintenance,Review,,Yes,"Café"';
  let destination;
  t.mock.method(globalThis, 'fetch', async url => { destination = url; return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } }); });
  const result = await sheet.fetch(sheetRequest());
  assert.equal(result.status, 200);
  assert.equal(destination, 'https://docs.google.com/spreadsheets/d/example/gviz/tq?tqx=out:csv&gid=42');
  assert.equal((await result.json()).csv, csv);
  assert.equal(result.headers.get('cache-control'), 'no-store');
});

test('turns Google authentication HTML and network timeouts into readable errors', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('<html>Sign in</html>', { headers: { 'Content-Type': 'text/html' } }));
  const auth = await sheet.fetch(sheetRequest());
  assert.equal(auth.status, 422); assert.match((await auth.json()).error, /could not be read/);
  mock.mock.mockImplementation(async () => { throw new DOMException('Timed out', 'TimeoutError'); });
  const timeout = await sheet.fetch(sheetRequest());
  assert.equal(timeout.status, 422); assert.match((await timeout.json()).error, /too long/);
});

test('enforces the deployment upload limit before reading oversized bodies', async () => {
  const result = await workbook.fetch(new Request(`${deployment}/api/workbook`, { method: 'POST', headers: { 'Content-Length': String(MAX_PAYLOAD_BYTES + 1) }, body: 'irrelevant' }));
  assert.equal(result.status, 413); assert.match((await result.json()).error, /4 MB/);
});

test('enforces the upload limit on chunked requests without Content-Length', async () => {
  let cancelled = false;
  const body = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(MAX_PAYLOAD_BYTES)); controller.enqueue(new Uint8Array(1)); },
    cancel() { cancelled = true; }
  });
  const request = new Request(`${deployment}/api/workbook`, { method: 'POST', body, duplex: 'half' });
  await assert.rejects(readLimitedBody(request), /exceeds 4 MB/);
  assert.equal(cancelled, true);
});

test('bounds Google responses and escaped JSON below the platform payload ceiling', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('a'.repeat(MAX_PAYLOAD_BYTES + 1), { headers: { 'Content-Type': 'text/csv' } }));
  assert.equal((await sheet.fetch(sheetRequest())).status, 413);
  const response = json({ csv: '"'.repeat(2_100_000) });
  assert.equal(response.status, 413);
  assert.ok(Buffer.byteLength(await response.text()) < MAX_PAYLOAD_BYTES);
});
