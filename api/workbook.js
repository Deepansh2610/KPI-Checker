import { readSheet } from 'read-excel-file/node';
import { json, sameOrigin, readLimitedBody } from '../lib/http.js';

export async function handleWorkbook(request) {
  if (request.method !== 'POST') return json({ error: 'Use POST to import an Excel workbook.' }, 405, { Allow: 'POST' });
  if (!sameOrigin(request)) return json({ error: 'Upload from this application only.' }, 403);
  try {
    const buffer = await readLimitedBody(request);
    const tab = new URL(request.url).searchParams.get('tab') || 1;
    const rows = await readSheet(buffer, tab);
    const csv = rows.map(row => row.map(value => '"' + String(value instanceof Date ? value.toISOString().slice(0, 10) : value ?? '').replaceAll('"', '""') + '"').join(',')).join('\n');
    return json({ csv });
  } catch (error) {
    if (error instanceof RangeError && error.message === 'Upload exceeds 4 MB.') return json({ error: 'Choose a file smaller than 4 MB.' }, 413);
    return json({ error: 'Unable to read this Excel file or tab. Use an unencrypted .xlsx file and check the tab name.' }, 422);
  }
}

export default { fetch: handleWorkbook };
