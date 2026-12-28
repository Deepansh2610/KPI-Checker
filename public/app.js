import { latestDate, ageInDays, parseDate } from './kpi.js';
import { withTeamConnections } from './team.js';

const icons = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  sheet: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h8M11 13v4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  sparkles: '<path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6zM20 2v4M18 4h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<circle cx="12" cy="12" r="8"/><path d="m8 12 3 3 5-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.55-2L20 8M4 16l2.35 3A7 7 0 0 0 17.9 17"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  edit: '<path d="m16 4 4 4M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15z"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
const $ = selector => document.querySelector(selector);
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORAGE_KEY = 'teampulse-workspace-v1';
let storageWarning = false;
let selected = new Set(), currentFilter = 'all', currentView = 'overview', oldestFirst = null, editId = null, refreshing = false, toastTimer;
const relativeISO = days => { const d = new Date(); d.setDate(d.getDate() - days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function demoData() {
  return [['Alex Morgan', 'QA Engineer', 'Quality Assurance', 0], ['Priya Sharma', 'Frontend Developer', 'Engineering', 1], ['James Wilson', 'Product Designer', 'Design', 5], ['Emily Chen', 'QA Engineer', 'Quality Assurance', 0], ['Michael Scott', 'Backend Developer', 'Engineering', 7], ['Sarah Johnson', 'Product Manager', 'Product', 2], ['David Kim', 'QA Engineer', 'Quality Assurance', 4], ['Olivia Davis', 'UI / UX Designer', 'Design', 3]].map(([name, role, department, days], i) => ({ id: `demo-${i}`, name, role, department, latest: relativeISO(days), source: 'demo', url: '', column: 'Date', format: 'MDY' }));
}
function validLink(value) { try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } }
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
let state = load();
function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { toast('Browser storage is unavailable. Keep this tab open; changes cannot be saved.'); } }
function toast(message) { clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').hidden = false; toastTimer = setTimeout(() => $('#toast').hidden = true, 6500); }
const dateLabel = iso => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not checked yet';
function status(s) { if (s.error) return 'error'; const age = ageInDays(s.latest); return age === null || age < 0 ? 'error' : age > 3 ? 'outdated' : 'current'; }
function visibleSheets() {
  const query = $('#search').value.toLowerCase().trim();
  return state.sheets.filter(s => (currentFilter === 'all' || status(s) === currentFilter) && ($('#department').value === 'all' || s.department === $('#department').value) && `${s.name} ${s.role || ''} ${s.department}`.toLowerCase().includes(query)).sort((a, b) => oldestFirst === null ? a.name.localeCompare(b.name) : oldestFirst ? (a.latest || '').localeCompare(b.latest || '') : (b.latest || '').localeCompare(a.latest || ''));
}
function renderDepartments() {
  const current = $('#department').value;
  $('#department').innerHTML = '<option value="all">All departments</option>' + [...new Set(state.sheets.map(s => s.department))].sort().map(d => `<option value="${escape(d)}">${escape(d)}</option>`).join('');
  if ([...$('#department').options].some(o => o.value === current)) $('#department').value = current;
}
function render() {
  const total = state.sheets.length, current = state.sheets.filter(s => status(s) === 'current').length, outdated = state.sheets.filter(s => status(s) === 'outdated').length, errors = total - current - outdated;
  $('#today-label').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#total-stat').textContent = total;
  $('#current-stat').innerHTML = `${current}<span class="stat-badge">${current ? 'Looking good' : total ? 'No recent entries' : 'Ready when you are'}</span>`;
  $('#outdated-stat').innerHTML = `${outdated}<span class="stat-badge warning">${outdated ? 'Needs attention' : 'All clear'}</span>`;
  for (const id of ['sheet-count', 'nav-count', 'all-count']) $(`#${id}`).textContent = total;
  $('#current-count').textContent = current; $('#outdated-count').textContent = outdated;
  $('#demo-indicator').hidden = !state.demo;
  $('#insight-title').textContent = errors ? `${errors} sheet${errors === 1 ? '' : 's'} couldn't be refreshed` : outdated ? 'A little nudge goes a long way' : total ? 'Your team is keeping the momentum' : 'Your team’s next chapter starts here';
  $('#insight-text').textContent = errors ? 'Check the marked sheets’ sharing permissions or date settings. Last known dates are shown for reference.' : outdated ? `${outdated} team member${outdated === 1 ? ' has' : 's have'} KPI entries older than 3 days. A quick check-in can help keep everyone on track.` : total ? 'Every KPI sheet has an entry within the last 3 days. You’re all caught up.' : 'Add your first Google Sheet to bring your team’s latest KPI updates into view.';
  $('#review-button').innerHTML = `${errors ? 'Review issues' : total ? 'Review sheets' : 'Add a sheet'} <span>→</span>`;
  document.querySelectorAll('.tab').forEach(t => { t.classList.toggle('active', t.dataset.filter === currentFilter); t.setAttribute('aria-pressed', String(t.dataset.filter === currentFilter)); });
  const visible = visibleSheets();
  $('#sheets-body').innerHTML = visible.map(s => {
    const age = ageInDays(s.latest), type = status(s), initials = s.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const avatarNumber = [...s.name].reduce((n, c) => n + c.charCodeAt(0), 0) % 8;
    const sourceNote = s.source === 'demo' ? 'Illustrative data' : s.source === 'google' ? 'Google Sheets · live refresh' : `${s.source.toUpperCase()} snapshot · re-upload to update`;
    return `<tr><td class="check-cell"><input type="checkbox" data-select="${escape(s.id)}" aria-label="Select ${escape(s.name)}" ${selected.has(s.id) ? 'checked' : ''}></td><td><div class="member-cell"><span class="avatar avatar-${avatarNumber}">${escape(initials)}</span><div><strong>${escape(s.name)}</strong><small>${escape(currentView === 'team' ? `${s.role || 'Team member'} · ${s.department}` : s.role || 'Team member')}</small></div></div></td><td class="department-value"><span class="dept-pill">${escape(s.department)}</span></td><td><span class="entry-date">${escape(dateLabel(s.latest))}</span><small class="relative-date" title="${escape(sourceNote)}">${!s.latest ? 'Waiting for sheet data' : s.error ? 'Last known entry' : age === 0 ? 'Today' : age === 1 ? 'Yesterday' : `${age} days ago`}${['csv', 'xlsx'].includes(s.source) ? ' · Upload' : ''}</small></td><td><span class="status-pill ${type}">${type === 'error' ? 'Check connection' : type === 'outdated' ? `Outdated since: ${age} days` : 'Up to date'}</span>${s.error ? `<small class="error-text">${escape(s.error)}</small>` : ''}</td><td>${s.source === 'demo' ? `<button class="sheet-link demo-link" aria-label="Demo KPI for ${escape(s.name)}">${icon('sheet')}Open sheet${icon('external')}</button>` : `<a class="sheet-link" href="${escape(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escape(s.name)}’s KPI sheet in a new tab">${icon('sheet')}Open sheet${icon('external')}</a>`}</td><td class="row-actions"><button class="edit-button" data-edit="${escape(s.id)}" aria-label="Edit ${escape(s.name)}’s KPI sheet" title="Edit sheet">${icon('edit')}</button></td></tr>`;
  }).join('');
  $('#empty-state').hidden = visible.length > 0;
  $('#empty-state h3').textContent = total ? 'No matching sheets' : 'Your whole team. One place.';
  $('#empty-state p').textContent = total ? 'Try a different name, department, or status filter.' : 'Add a KPI sheet to start tracking your team’s updates.';
  $('#empty-add').hidden = !!total;
  $('#explore-demo').hidden = !!total;
  $('#results-count').textContent = `Showing ${visible.length} of ${total} ${currentView === 'team' ? 'team members' : 'KPI sheets'}`;
  $('#selection-bar').hidden = selected.size === 0;
  $('#selection-label').textContent = `${selected.size} sheet${selected.size === 1 ? '' : 's'} selected`;
  $('#select-all').checked = visible.length > 0 && visible.every(s => selected.has(s.id));
  $('#select-all').indeterminate = visible.some(s => selected.has(s.id)) && !$('#select-all').checked;
}
function setFilter(filter) { currentFilter = filter; selected.clear(); render(); }
function switchView(view) {
  currentView = view; currentFilter = 'all'; selected.clear(); $('#search').value = ''; $('#department').value = 'all';
  const copy = { overview: ['Team overview', 'Overview', "Stay on top of your team’s progress, one update at a time.", "Your team's KPI sheets", 'The latest updates, without opening every spreadsheet.'], sheets: ['KPI sheets', 'KPI sheets', 'Every spreadsheet connected. Every update in view.', 'All KPI sheets', 'Manage your connections and keep your sources up to date.'], team: ['Team members', 'Team members', 'The people behind the progress. Keep everyone in sync.', 'Your team', 'People, departments, and their latest KPI activity.'] }[view];
  $('#page-title').innerHTML = `${copy[0]}<span class="heading-dot">.</span>`; $('#breadcrumb-current').textContent = copy[1]; $('#page-description').textContent = copy[2]; $('#section-title').innerHTML = `${copy[3]} <span id="sheet-count" class="count-badge"></span>`; $('#panel-description').textContent = copy[4];
  $('.sheets-panel').classList.toggle('team-mode', view === 'team');
  document.querySelectorAll('.nav-item').forEach(n => { n.classList.toggle('active', n.dataset.view === view); if (n.dataset.view === view) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
  document.title = `TeamPulse — ${copy[0]}`; render();
}
function confirmAction(title, message, action, label = 'Continue') {
  $('#confirm-title').textContent = title; $('#confirm-text').textContent = message; $('#confirm-ok').textContent = label;
  $('#confirm-ok').onclick = () => { $('#confirm-dialog').close(); action(); };
  $('#confirm-dialog').showModal();
}
const form = $('#sheet-form');
function updateSource() {
  const source = new FormData(form).get('source');
  $('#csv-field').hidden = source !== 'csv'; $('#google-note').hidden = source !== 'google';
  $('#excel-tab-field').hidden = source !== 'csv';
  form.elements.file.required = source === 'csv' && (!editId || !['csv', 'xlsx'].includes(state.sheets.find(s => s.id === editId)?.source));
  $('#save-button').textContent = editId ? 'Save changes' : source === 'google' ? 'Connect sheet ↗' : 'Import sheet ↗';
}
function openForm(id = null) {
  form.reset(); editId = id; $('#form-error').hidden = true;
  const s = state.sheets.find(s => s.id === id);
  if (s?.source === 'demo') { toast('These are example team members. Add your own KPI sheet to start your workspace.'); return; }
  $('#modal-title').textContent = id ? 'Edit KPI sheet' : 'Add a KPI sheet';
  if (s) {
    for (const key of ['name', 'role', 'department', 'url', 'column', 'format']) form.elements[key].value = s[key] || (key === 'column' ? 'Date' : '');
    form.elements.source.value = s.source === 'google' ? 'google' : 'csv';
    form.elements.tab.value = s.tab || '';
  }
  $('#remove-sheet').hidden = !id; updateSource(); $('#sheet-dialog').showModal();
}
async function fetchSheet(url) {
  const response = await fetch(`/api/sheet?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(20000) });
  const result = await readApiResponse(response);
  if (!response.ok) throw new Error(result.error || 'Unable to read this sheet.');
  return result.csv;
}
async function readApiResponse(response) {
  if (!(response.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(response.status === 413 ? 'This file or sheet export is too large. Please use a smaller export (under 4 MB).' : response.status === 504 ? 'The server took too long to respond. Please try again.' : 'The server could not process this request. Please try again shortly.');
  }
  return response.json();
}
async function readUpload(file, tab) {
  if (file.size > 4_000_000) throw new Error('Please choose a file smaller than 4 MB.');
  if (/\.csv$/i.test(file.name)) return { csv: await file.text(), source: 'csv' };
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Choose a .xlsx or .csv file. Older .xls files must be saved as .xlsx first.');
  const response = await fetch(`/api/workbook?tab=${encodeURIComponent(tab)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file, signal: AbortSignal.timeout(20000) });
  const result = await readApiResponse(response);
  if (!response.ok) throw new Error(result.error || 'The Excel file could not be read.');
  return { csv: result.csv, source: 'xlsx' };
}
form.addEventListener('submit', async event => {
  event.preventDefault(); $('#form-error').hidden = true;
  const data = new FormData(form); const old = state.sheets.find(s => s.id === editId);
  const record = { id: editId || crypto.randomUUID(), name: data.get('name').trim(), role: data.get('role').trim(), department: data.get('department').trim(), url: data.get('url').trim(), column: data.get('column').trim(), format: data.get('format'), tab: data.get('tab').trim(), source: data.get('source') };
  try {
    if (![record.name, record.department, record.column].every(Boolean)) throw new Error('Enter a team member, department, and date column.');
    if (!validLink(record.url)) throw new Error('Enter a valid https:// link for the original KPI sheet.');
    if (state.sheets.some(s => s.id !== editId && s.url === record.url && s.tab === record.tab)) throw new Error('This KPI sheet is already connected. Edit the existing sheet to update it.');
    $('#save-button').disabled = true; $('#save-button').textContent = 'Reading dates…';
    if (record.source === 'google') {
      const csv = await fetchSheet(record.url); record.latest = latestDate(csv, record.column, record.format);
    } else {
      const file = form.elements.file.files[0];
      if (file) { const result = await readUpload(file, record.tab); record.source = result.source; record.latest = latestDate(result.csv, record.column, record.format); }
      else if (old && ['csv', 'xlsx'].includes(old.source)) {
        if (old.column !== record.column || old.format !== record.format || old.tab !== record.tab) throw new Error('Upload the file again to apply new date or tab settings.');
        record.source = old.source; record.latest = old.latest;
      } else throw new Error('Choose an Excel or CSV file to import.');
    }
    record.checkedAt = new Date().toISOString();
    if (state.demo) { state.demo = false; state.sheets = []; }
    const index = state.sheets.findIndex(s => s.id === record.id);
    if (index >= 0) state.sheets[index] = record; else state.sheets.push(record);
    persist(); selected.clear(); currentFilter = 'all'; $('#search').value = ''; $('#department').value = 'all'; renderDepartments(); render(); $('#sheet-dialog').close();
    toast(`${record.name}’s KPI sheet ${editId ? 'updated' : 'connected'}. Latest entry: ${dateLabel(record.latest)}.`);
  } catch (error) { $('#form-error').textContent = error.name === 'TimeoutError' ? 'Reading the sheet timed out. Please try again.' : error.message; $('#form-error').hidden = false; }
  finally { $('#save-button').disabled = false; updateSource(); }
});
async function refreshAll(manual = false) {
  if (refreshing) return; const sheets = state.sheets.filter(s => s.source === 'google');
  if (!sheets.length) { render(); if (manual) toast(state.demo ? 'You’re viewing illustrative data. Connect your team’s Google Sheets to refresh real updates.' : 'Freshness recalculated. Uploaded files are snapshots; edit a sheet to upload a newer export.'); return; }
  refreshing = true; $('#refresh-button').disabled = true; $('#refresh-button').classList.add('spinning'); $('#refresh-button>span:last-child').textContent = 'Refreshing…';
  let failed = 0;
  await Promise.all(sheets.map(async sheet => {
    try { const csv = await fetchSheet(sheet.url); const latest = latestDate(csv, sheet.column, sheet.format); if (state.sheets.includes(sheet)) { sheet.latest = latest; delete sheet.error; sheet.checkedAt = new Date().toISOString(); } }
    catch (error) { if (state.sheets.includes(sheet)) sheet.error = error.name === 'TimeoutError' ? 'Connection timed out. Try refreshing again.' : error.message; failed++; }
  }));
  persist(); refreshing = false; $('#refresh-button').disabled = false; $('#refresh-button').classList.remove('spinning'); $('#refresh-button>span:last-child').textContent = 'Refresh all'; render();
  if (manual) toast(failed ? `${sheets.length - failed} refreshed; ${failed} need attention. Check the marked sheets.` : `${sheets.length} Google Sheet${sheets.length === 1 ? '' : 's'} refreshed successfully.`);
}
document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
document.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
document.querySelectorAll('[data-stat]').forEach(b => b.addEventListener('click', () => { setFilter(b.dataset.stat); $('.sheets-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
$('#search').addEventListener('input', () => { selected.clear(); render(); });
$('#department').addEventListener('change', () => { selected.clear(); render(); });
$('#sort-date').addEventListener('click', () => { oldestFirst = !oldestFirst; $('#sort-date>span').textContent = oldestFirst ? '↑' : '↓'; $('#sort-date').closest('th').setAttribute('aria-sort', oldestFirst ? 'ascending' : 'descending'); render(); });
$('#sheets-body').addEventListener('click', e => { const edit = e.target.closest('[data-edit]'); if (edit) openForm(edit.dataset.edit); if (e.target.closest('.demo-link')) toast('This is an illustrative sheet. Add a real KPI sheet to open its link in a new tab.'); });
$('#sheets-body').addEventListener('change', e => { if (e.target.matches('[data-select]')) { e.target.checked ? selected.add(e.target.dataset.select) : selected.delete(e.target.dataset.select); render(); } });
$('#select-all').addEventListener('change', e => { visibleSheets().forEach(s => e.target.checked ? selected.add(s.id) : selected.delete(s.id)); render(); });
$('#remove-selected').addEventListener('click', () => confirmAction('Remove selected sheets?', 'This removes their connections from this dashboard. Your original Google Sheets and uploaded files remain untouched.', () => { state.sheets = state.sheets.filter(s => !selected.has(s.id)); selected.clear(); persist(); renderDepartments(); render(); toast('Selected sheets removed.'); }, 'Remove sheets'));
$('#start-team').addEventListener('click', () => confirmAction('Make room for your team', 'Clear the illustrative team and connect your own KPI sheets. You can add as many team members as you need.', () => { state = { demo: false, sheets: [] }; selected.clear(); persist(); renderDepartments(); render(); openForm(); }, 'Let’s get started'));
$('#review-button').addEventListener('click', () => { if (!state.sheets.length) return openForm(); setFilter(state.sheets.some(s => status(s) === 'error') ? 'error' : state.sheets.some(s => status(s) === 'outdated') ? 'outdated' : 'all'); $('.sheets-panel').scrollIntoView({ behavior: 'smooth' }); });
$('#refresh-button').addEventListener('click', () => refreshAll(true));
$('#add-button').addEventListener('click', () => openForm()); $('#empty-add').addEventListener('click', () => openForm());
$('#explore-demo').addEventListener('click', () => { if (state.sheets.length) return; state = { demo: true, sheets: demoData() }; selected.clear(); currentFilter = 'all'; $('#search').value = ''; persist(); renderDepartments(); render(); });
document.querySelectorAll('.close-dialog').forEach(b => b.addEventListener('click', () => $('#sheet-dialog').close()));
document.querySelectorAll('input[name="source"]').forEach(r => r.addEventListener('change', updateSource));
$('#help-button').addEventListener('click', () => $('#help-dialog').showModal());
document.querySelectorAll('.close-help').forEach(b => b.addEventListener('click', () => $('#help-dialog').close()));
$('#confirm-cancel').addEventListener('click', () => $('#confirm-dialog').close());
$('#remove-sheet').addEventListener('click', () => { const id = editId; $('#sheet-dialog').close(); confirmAction('Remove this KPI sheet?', 'This removes the connection from your dashboard. The original spreadsheet remains untouched.', () => { state.sheets = state.sheets.filter(s => s.id !== id); selected.delete(id); persist(); renderDepartments(); render(); toast('KPI sheet removed.'); }, 'Remove sheet'); });
renderDepartments(); render(); if (storageWarning) toast('Saved data could not be loaded. Browser storage may be unavailable.');
refreshAll();
setInterval(() => { if (!document.hidden) refreshAll(); }, 5 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); refreshAll(); } });
setInterval(() => render(), 60000);
