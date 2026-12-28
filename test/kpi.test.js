import test from 'node:test';
import assert from 'node:assert/strict';
import { readSheet } from 'read-excel-file/node';
import { latestDate, ageInDays, parseDate, parseCSV } from '../public/kpi.js';

const today = new Date(2026, 11, 28, 0, 5);
const headers = 'Date,Company/Project,Task Type,Task,URL to task,Completed,Notes\n';
test('reads the provided Google Sheet headers and finds the latest date, regardless of row order', () => {
  assert.equal(latestDate(headers + '12/18/2026,Project,Maintenance,Task,,Yes,\n12/16/2026,Project,Maintenance,Task,,Yes,\n', 'Date', 'MDY', today), '2026-12-18');
});
test('uses calendar days with the exact more-than-three-day threshold', () => {
  assert.equal(ageInDays('2026-12-25', today), 3);
  assert.equal(ageInDays('2026-12-24', today), 4);
  assert.equal(ageInDays('2026-12-28', today), 0);
  assert.equal(ageInDays('2026-12-18', today), 10);
});
test('ignores future template dates, blanks, invalid dates, and dates in unrelated columns', () => {
  const csv = headers + '12/18/2026,Project,Maintenance,Task,,,\n01/01/2027,Project,Maintenance,Task,,,\n,Project,Maintenance,Task,,,12/28/2026\n02/30/2026,,,,,,\n';
  assert.equal(latestDate(csv, 'Date', 'MDY', today), '2026-12-18');
  assert.throws(() => latestDate('Date\n01/01/2027\n', 'Date', 'MDY', today), /No valid dates/);
});
test('supports both numeric date conventions and ISO dates while rejecting rollover dates', () => {
  assert.equal(parseDate('12/05/2026', 'MDY'), '2026-12-05');
  assert.equal(parseDate('12/05/2026', 'DMY'), '2026-05-12');
  assert.equal(parseDate('2026-12-18', 'MDY'), '2026-12-18');
  assert.equal(parseDate('02/29/2026', 'MDY'), null);
  assert.equal(parseDate('02/29/2024', 'MDY'), '2024-02-29');
});
test('handles CSV quotes, commas, multiline notes, BOM and CRLF', () => {
  const csv = '\uFEFFDate,Notes\r\n12/18/2026,"A comma, a ""quote""\nand a newline"\r\n';
  assert.deepEqual(parseCSV(csv), [['Date', 'Notes'], ['12/18/2026', 'A comma, a "quote"\nand a newline']]);
  assert.equal(latestDate(csv, 'Date', 'MDY', today), '2026-12-18');
  assert.throws(() => parseCSV('Date,Notes\n12/18/2026,"unfinished'), /unclosed/);
});
test('does not silently use another date column when the requested heading is missing', () => {
  assert.throws(() => latestDate('Due date,Notes\n12/28/2026,Example', 'Date', 'MDY', today), /not found/);
});
test('headerless files include the first row and support explicit column letters', () => {
  assert.equal(latestDate('12/18/2026,Task\n12/16/2026,Task', '@A', 'MDY', today), '2026-12-18');
  assert.equal(latestDate('Task,12/18/2026\nTask,12/16/2026', '@B', 'MDY', today), '2026-12-18');
});
test('provided sample workbook resolves to December 18 and 10 days out of date', async t => {
  let rows;
  try { rows = await readSheet(new URL('../sample-KPI.xlsx', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')); }
  catch (error) { if (error.code === 'ENOENT') { t.skip('Optional user sample is not present'); return; } throw error; }
  const csv = rows.map(row => row.map(v => '"' + String(v instanceof Date ? v.toISOString().slice(0, 10) : v ?? '').replaceAll('"', '""') + '"').join(',')).join('\n');
  assert.equal(rows.length, 34);
  const latest = latestDate(csv, '@A', 'MDY', today);
  assert.equal(latest, '2026-12-18');
  assert.equal(ageInDays(latest, today), 10);
});
