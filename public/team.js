// Shared team connections shipped with every deployment. No sheet contents or credentials.
const spreadsheet = 'https://docs.google.com/spreadsheets/d/1o7ir1azRbf2YnFRO3S-Fyghs0Xk9nzLkcTyEyMuN5Xs/edit';
export const TEAM_VERSION = 1;
export function teamConnections() {
  return [
    ['Danny Machado', '1243406717'],
    ['Joao Silva', '1854242615'],
    ['Antonio Cruz', '2022912166'],
    ['Luis Dornelas', '636593985'],
    ['Florencia Viale', '1917264129'],
    ['Danila Perez', '663005756'],
    ['Gabriel Leao', '1533273961'],
  ].map(([name, gid]) => ({
    id: `team-${gid}`, name, role: '', department: 'Team',
    url: `${spreadsheet}?gid=${gid}#gid=${gid}`,
    source: 'google', column: 'Date', format: 'MDY', tab: '', latest: null,
  }));
}

function googleTab(sheet) {
  if (sheet.source !== 'google') return null;
  try {
    const url = new URL(sheet.url);
    const id = url.hostname === 'docs.google.com' && url.pathname.match(/^\/spreadsheets\/d\/([^/]+)/)?.[1];
    return id ? `${id}:${url.searchParams.get('gid') || new URLSearchParams(url.hash.slice(1)).get('gid') || '0'}` : null;
  } catch { return null; }
}

// Seed once per version so local edits/removals remain respected after reload.
// Bump TEAM_VERSION when changing the shared roster to migrate existing browsers.
export function withTeamConnections(stored) {
  if (stored && !stored.demo && stored.teamVersion === TEAM_VERSION) return stored;
  const sheets = stored && !stored.demo ? [...stored.sheets] : [];
  for (const connection of teamConnections()) {
    if (!sheets.some(sheet => googleTab(sheet) === googleTab(connection))) sheets.push(connection);
  }
  return { ...stored, demo: false, teamVersion: TEAM_VERSION, sheets };
}
