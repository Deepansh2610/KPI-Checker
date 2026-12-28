// Local development adapter. Vercel serves public/ and invokes api/*.js directly.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sheet from './api/sheet.js';
import workbook from './api/workbook.js';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const handlers = { '/api/sheet': sheet.fetch, '/api/workbook': workbook.fetch };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (handlers[url.pathname]) {
      const init = { method: req.method, headers: req.headers };
      if (!['GET', 'HEAD'].includes(req.method)) { init.body = Readable.toWeb(req); init.duplex = 'half'; }
      const response = await handlers[url.pathname](new Request(url, init));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    const files = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/styles.css': 'styles.css', '/kpi.js': 'kpi.js', '/team.js': 'team.js', '/favicon.svg': 'favicon.svg' };
    if (!files[url.pathname]) { res.writeHead(404); return res.end('Not found'); }
    const filename = path.join(root, files[url.pathname]);
    const data = await readFile(filename);
    res.writeHead(200, { 'Content-Type': `${types[path.extname(filename)]}; charset=utf-8`, 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch { if (!res.headersSent) res.writeHead(500); res.end('Unable to process this request'); }
});
const port = Number(process.env.PORT) || 3000;
server.listen(port, '127.0.0.1', () => console.log(`TeamPulse is running at http://localhost:${port}`));
