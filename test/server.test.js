import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { latestDate } from '../public/kpi.js';

let server, base;
before(async () => {
  const port = 3137;
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['server.js'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env: { ...process.env, PORT: String(port) }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'error').then(([error]) => { throw error; }),
    new Promise((_, reject) => { const timer = setTimeout(() => reject(new Error('Test server did not start')), 10000); timer.unref(); })
  ]);
});
after(() => server?.kill());
test('serves the app and returns real 404s for unknown paths', async () => {
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /TeamPulse/);
  const team = await fetch(`${base}/team.js`);
  assert.equal(team.status, 200);
  assert.match(team.headers.get('content-type'), /javascript/);
  assert.match(await team.text(), /Danny Machado/);
  assert.equal((await fetch(`${base}/package.json`)).status, 404);
  assert.equal((await fetch(`${base}/missing`)).status, 404);
});
test('rejects URLs outside canonical HTTPS Google Sheets without fetching them', async () => {
  for (const input of ['https://example.com/sheet', 'http://docs.google.com/spreadsheets/d/example', 'https://docs.google.com.evil.example/spreadsheets/d/example', 'https://user:password@docs.google.com/spreadsheets/d/example', 'https://docs.google.com:444/spreadsheets/d/example', 'https://docs.google.com/spreadsheets/d/example/edit#gid=invalid']) {
    const response = await fetch(`${base}/api/sheet?url=${encodeURIComponent(input)}`);
    assert.equal(response.status, 400);
    assert.ok((await response.json()).error);
  }
});
test('rejects unexpected cross-origin Excel uploads', async () => {
  const response = await fetch(`${base}/api/workbook`, { method: 'POST', headers: { Origin: 'https://example.com' }, body: 'not a workbook' });
  assert.equal(response.status, 403);
});
test('reports invalid Excel files clearly', async () => {
  const response = await fetch(`${base}/api/workbook`, { method: 'POST', body: 'not a workbook' });
  assert.equal(response.status, 422);
  assert.match((await response.json()).error, /Unable to read/);
});
test('imports the supplied Excel sample through the HTTP upload endpoint', async t => {
  let sample;
  try { sample = await readFile(new URL('../sample-KPI.xlsx', import.meta.url)); }
  catch (error) { if (error.code === 'ENOENT') { t.skip('Optional user sample is not present'); return; } throw error; }
  const response = await fetch(`${base}/api/workbook`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: sample });
  assert.equal(response.status, 200);
  assert.equal(latestDate((await response.json()).csv, '@A', 'MDY', new Date(2026, 11, 28)), '2026-12-18');
});
