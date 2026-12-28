import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teamConnections, withTeamConnections, TEAM_VERSION } from '../public/team.js';

test('a fresh browser gets the seven real Google tabs with no invented dates', () => {
  const state = withTeamConnections();
  assert.equal(state.demo, false);
  assert.equal(state.teamVersion, TEAM_VERSION);
  assert.deepEqual(state.sheets.map(s => [s.name, new URL(s.url).searchParams.get('gid')]), [
    ['Danny Machado', '1243406717'], ['Joao Silva', '1854242615'],
    ['Antonio Cruz', '2022912166'], ['Luis Dornelas', '636593985'],
    ['Florencia Viale', '1917264129'], ['Danila Perez', '663005756'],
    ['Gabriel Leao', '1533273961'],
  ]);
  for (const sheet of state.sheets) {
    assert.equal(new URL(sheet.url).pathname, '/spreadsheets/d/1o7ir1azRbf2YnFRO3S-Fyghs0Xk9nzLkcTyEyMuN5Xs/edit');
    assert.equal(sheet.source, 'google');
    assert.equal(sheet.column, 'Date');
    assert.equal(sheet.format, 'MDY');
    assert.equal(sheet.latest, null);
  }
  assert.equal(new Set(state.sheets.map(s => s.id)).size, 7);
});

test('existing demo workspaces are replaced with the real team', () => {
  const state = withTeamConnections({ demo: true, sheets: [{ id: 'demo-0' }] });
  assert.equal(state.sheets.length, 7);
  assert.ok(state.sheets.every(s => s.source === 'google'));
});

test('migration preserves existing settings and extra sheets and deduplicates equivalent tab links', () => {
  const existing = { ...teamConnections()[0], id: 'old-id', department: 'Engineering', format: 'DMY', latest: '2026-12-18' };
  existing.url = existing.url.split('?')[0] + '#gid=1243406717';
  const extra = { ...existing, id: 'extra', url: 'https://docs.google.com/spreadsheets/d/another/edit' };
  const stored = { demo: false, sheets: [existing, extra] };
  const state = withTeamConnections(stored);
  assert.equal(state.sheets.length, 8);
  assert.equal(state.sheets[0], existing);
  assert.equal(state.sheets[1], extra);
  assert.equal(stored.sheets.length, 2);
  assert.deepEqual(withTeamConnections(JSON.parse(JSON.stringify(state))), state);
});

test('local removals survive reload and fresh browsers still get the complete team', () => {
  const state = withTeamConnections();
  state.sheets = [];
  assert.equal(withTeamConnections(state).sheets.length, 0);
  assert.equal(withTeamConnections().sheets.length, 7);
});
