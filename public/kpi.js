export function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { field += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) { row.push(field.trim()); field = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field.trim()); if (row.some(Boolean)) rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (quoted) throw new Error('The CSV contains an unclosed quoted field. Please export it again.');
  row.push(field.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}
export function dayNumber(date = new Date()) { return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000; }
export function parseDate(value, format = 'DMY') {
  if (!value) return null;
  const s = String(value).trim();
  let y, m, d, match;
  if ((match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/))) [, y, m, d] = match;
  else if ((match = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/))) { y = match[3]; d = match[format === 'MDY' ? 2 : 1]; m = match[format === 'MDY' ? 1 : 2]; }
  else if (/^(?:\d{1,2}[ -][A-Za-z]{3,9}[ ,\-]+\d{4}|[A-Za-z]{3,9} \d{1,2},? \d{4})$/.test(s)) {
    const parsed = new Date(s); if (Number.isNaN(+parsed)) return null; y = parsed.getFullYear(); m = parsed.getMonth() + 1; d = parsed.getDate();
  } else return null;
  const date = new Date(Date.UTC(+y, +m - 1, +d));
  return date.getUTCFullYear() === +y && date.getUTCMonth() === +m - 1 && date.getUTCDate() === +d ? date.toISOString().slice(0, 10) : null;
}
export function ageInDays(iso, now = new Date()) { const parsed = parseDate(iso); return parsed ? dayNumber(now) - Date.parse(parsed) / 86400000 : null; }
export function latestDate(csv, column = 'Date', format = 'DMY', now = new Date()) {
  const rows = parseCSV(csv);
  const columnLetter = column.trim().match(/^@([A-Za-z]{1,3})$/);
  const headerIndex = columnLetter ? -1 : rows.findIndex(row => row.some(cell => cell.toLowerCase() === column.trim().toLowerCase()));
  if (!columnLetter && headerIndex === -1) throw new Error(`Column “${column}” was not found. Enter the exact heading, or @A for a headerless first column.`);
  const index = columnLetter ? [...columnLetter[1].toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1 : rows[headerIndex].findIndex(cell => cell.toLowerCase() === column.trim().toLowerCase());
  const today = dayNumber(now);
  const dates = rows.slice(headerIndex + 1).map(row => parseDate(row[index], format)).filter(date => date && Date.parse(date) / 86400000 <= today);
  if (!dates.length) throw new Error('No valid dates on or before today were found in that column. Check the date format and column name.');
  return dates.sort().at(-1);
}
