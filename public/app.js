import { latestDate, ageInDays, parseDate } from './kpi.js';
import { withTeamConnections } from './team.js';

const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORAGE_KEY = 'teampulse-workspace-v1';
let storageWarning = false, refreshing = false, lastRefresh = null;

function validLink(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return withTeamConnections();
    const stored = JSON.parse(raw);
    if (!stored || !Array.isArray(stored.sheets) || typeof stored.demo !== 'boolean') throw new Error();
    stored.sheets = stored.sheets.filter(s => s && typeof s.id === 'string' && typeof s.name === 'string' && typeof s.department === 'string' && ['google', 'csv', 'xlsx', 'demo'].includes(s.source) && (s.source === 'demo' || validLink(s.url)) && (parseDate(s.latest) || (s.source === 'google' && s.latest == null)));
    return withTeamConnections(stored);
  } catch { storageWarning = true; return withTeamConnections(); }
}
const state = load();
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { storageWarning = true; }
}
const dateLabel = iso => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not checked yet';
function status(sheet) {
  if (sheet.error) return 'error';
  const age = ageInDays(sheet.latest);
  if (age === null) return 'pending';
  return age < 0 ? 'error' : age > 3 ? 'outdated' : 'current';
}
function render() {
  $('#today-label').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#total-stat').textContent = state.sheets.length;
  $('#current-stat').textContent = state.sheets.filter(s => status(s) === 'current').length;
  $('#outdated-stat').textContent = state.sheets.filter(s => status(s) === 'outdated').length;
  $('#sheets-body').innerHTML = [...state.sheets].sort((a, b) => a.name.localeCompare(b.name)).map(sheet => {
    const age = ageInDays(sheet.latest), type = status(sheet);
    const initials = sheet.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const label = type === 'error' ? 'Check connection' : type === 'pending' ? 'Checking sheet…' : type === 'outdated' ? `Outdated since: ${age} days` : 'Up to date';
    const relative = !sheet.latest ? 'Waiting for sheet data' : sheet.error ? 'Last known entry' : age === 0 ? 'Today' : age === 1 ? 'Yesterday' : `${age} days ago`;
    const snapshot = ['csv', 'xlsx'].includes(sheet.source) ? ' · Saved snapshot' : '';
    return `<tr>
      <td class="member-cell"><div class="member"><span class="avatar" aria-hidden="true">${escape(initials)}</span><span class="member-name">${escape(sheet.name)}</span></div></td>
      <td class="date-cell"><span class="entry-date">${escape(dateLabel(sheet.latest))}</span><small class="relative-date">${escape(relative + snapshot)}</small></td>
      <td class="status-cell"><span class="status-pill ${type}">${escape(label)}</span>${sheet.error ? `<small class="error-text">${escape(sheet.error)}</small>` : ''}</td>
      <td class="sheet-cell"><a class="sheet-link" href="${escape(sheet.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escape(sheet.name)}’s KPI sheet in a new tab">Open sheet<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg></a></td>
    </tr>`;
  }).join('');
  $('#empty-state').hidden = state.sheets.length > 0;
  $('#storage-warning').hidden = !storageWarning;
  $('#refresh-button').disabled = refreshing;
  $('#refresh-button span').textContent = refreshing ? 'Refreshing…' : 'Refresh';
  const errors = state.sheets.filter(s => status(s) === 'error').length;
  const updated = lastRefresh ? `Last checked at ${lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : '';
  $('#refresh-status').textContent = refreshing ? 'Checking Google Sheets…' : `${updated}${errors ? ` ${errors} sheet${errors === 1 ? '' : 's'} couldn’t be refreshed.` : ''}`.trim();
}

async function fetchSheet(url) {
  const response = await fetch(`/api/sheet?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(20000) });
  if (!(response.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(response.status === 413 ? 'This sheet export is too large (over 4 MB).' : response.status === 504 ? 'The server took too long to respond. Try refreshing again.' : 'The server could not read this sheet. Try refreshing again.');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Unable to read this sheet.');
  return result.csv;
}
async function refreshAll() {
  if (refreshing) return;
  refreshing = true;
  render();
  await Promise.all(state.sheets.filter(s => s.source === 'google').map(async sheet => {
    try {
      sheet.latest = latestDate(await fetchSheet(sheet.url), sheet.column, sheet.format);
      delete sheet.error;
      sheet.checkedAt = new Date().toISOString();
    } catch (error) {
      sheet.error = error.name === 'TimeoutError' ? 'Connection timed out. Try refreshing again.' : error.message;
    }
  }));
  persist();
  lastRefresh = new Date();
  refreshing = false;
  render();
}

$('#refresh-button').addEventListener('click', refreshAll);
refreshAll();
setInterval(() => { if (!document.hidden) refreshAll(); }, 5 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshAll(); });
setInterval(render, 60000);
