# TeamPulse

A manager dashboard for tracking the freshness of team members’ KPI Google Sheets.

For a new agent session, start with [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md). It records the requirements, functionality, architecture, progress, verification, deployment status, and remaining limitations.

Uses Node.js 24, pinned in `package.json` and `.nvmrc`. Install and run locally:

```powershell
npm.cmd install
npm.cmd start
```

Open http://localhost:3000. `npm.cmd run dev` restarts the local server when source files change. Run the date parsing and workbook checks with `npm.cmd test`.

## Deploy to Vercel

The project is configured for Vercel with static assets in `public/` and two Node.js Functions: `api/sheet.js` and `api/workbook.js`. No environment variables or frontend build step are required. `server.js` is only the local development adapter; Vercel calls the same handlers directly.

### Deploy from this folder

With Vercel CLI installed, run the following from the project root and sign in/link a project when prompted:

```powershell
vercel
```

This creates a preview deployment. After reviewing it, publish production with:

```powershell
vercel --prod
```

On Windows, use `vercel.cmd` if PowerShell blocks the CLI wrapper.

### Deploy through Git

Push the project to a Git repository, then import that repository into Vercel. Choose the repository root as the Root Directory and **Other** as the Framework Preset. The checked-in `vercel.json` supplies:

| Setting | Value |
| --- | --- |
| Install Command | `npm ci` |
| Build Command | Empty (disabled) |
| Output Directory | `public` |
| Node.js Version | `24.x` |
| Function maximum duration | 30 seconds |
| Environment Variables | None |

Do not set the Root Directory to `public`; Vercel needs the root `api/`, `lib/`, and package files. Do not use `npm start` as the Build Command. Keep the framework preset **Other** so the static page and both API functions deploy together.

`.vercelignore` excludes the sample workbook, tests, local dependencies, environment files, and logs from CLI uploads. The sample also sits outside `public/`, so it is not a public static asset on Git deployments.

After deployment, confirm the seven built-in team connections appear in a fresh browser, refresh them, check the latest dates and statuses, and open their links in new tabs. An invalid Google Sheet link should show a readable error. Relative `/api/…` URLs work on preview, production, and custom domains without configuration.

The implementation follows [Vercel’s standalone Web handler API](https://vercel.com/docs/functions/functions-api-reference), [static configuration](https://vercel.com/docs/project-configuration/vercel-json), and [supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Uploads and JSON responses are limited to 4,000,000 bytes, below the default [function payload limit](https://vercel.com/docs/functions/limitations); exports with substantial JSON escaping may reach the response limit sooner.

## Built-in team connections

The seven Google Sheet tabs for Danny Machado, Joao Silva, Antonio Cruz, Luis Dornelas, Florencia Viale, Danila Perez, and Gabriel Leao are configured in `public/team.js`. Every new browser or device starts with these connections and refreshes their dates automatically. No database or environment variables are needed. Deploy the updated code to Vercel for this behavior to reach the hosted website.

Existing demo workspaces are replaced automatically. Existing real workspaces get missing connections once, matched by spreadsheet ID and tab `gid` to avoid duplicates while preserving saved settings and cached dates. Entries have no cached date until a successful refresh; failed fetches keep the connection and show an error. All defaults use the `Date` column and MDY format, with department `Team` because no departments were supplied.

To change the shared roster, edit `public/team.js`, increment `TEAM_VERSION`, and redeploy. Each version adds missing tabs to existing real workspaces; it preserves local records and settings, so removing a roster entry from code does not delete it from an existing browser. Previously saved browser connections and settings are preserved; the simplified dashboard no longer has add, edit, or removal controls. A fresh browser always gets the configured team. The bundled names and links are visible to anyone who can access the website's source; Google sharing permissions still control access to sheet contents.

## Dashboard

One page shows the team summary and each person's latest KPI entry, freshness status, and **Open sheet** link. Use **Refresh** to check the sheets immediately. Refresh also runs on page load, every five minutes while visible, and when returning to the page. The footer shows the most recent check time and any refresh failures. On small screens, rows stack into compact cards.

The sidebar, alternate views, status tabs, search, department controls, demo, decorative charts, help dialog, and add/edit/import/removal forms have been removed. Maintain the shared connections in `public/team.js` and redeploy when the roster changes. Existing cached metadata is preserved. Previously imported snapshots still display with a snapshot label, but the dashboard no longer offers imports. The workbook API remains available for compatibility.

Google Sheets must be readable without signing in. Authenticated Google access is not implemented. The link's `gid` selects the worksheet tab. The expected date column is **Date**, using MDY numeric dates; ISO dates also work.

## Freshness rules

- Find the latest valid date on or before today within the configured date column, regardless of row order. Blank, invalid, and future dates are ignored.
- Compare calendar dates in the viewer’s local timezone. Exactly 3 days old is up to date; 4 or more days shows **Outdated since: N days**.
- Google Sheets refresh on page load, every five minutes while visible, when returning to the tab, and with **Refresh**. Dates and badges also recalculate each minute.
- Read failures show **Check connection** with the problem and last known entry. Unreadable sheets are excluded from both the up-to-date and outdated counts.
- Each real sheet link opens in a new tab with `noopener noreferrer`.

## Scope

The first launch uses the built-in team connections. Browser-specific metadata and cached dates are stored in localStorage; there is no account system or backend database. The dashboard uses local system fonts and a single responsive table without navigation tabs or management controls.

The local development server binds to `127.0.0.1`; the deployed application uses Vercel Functions. The Google Sheets proxy only accepts canonical HTTPS Google Sheets links. The HTTPS upload origin check automatically uses the current preview, production, or custom domain. API responses are not cached, and static responses include basic browser security headers.

The built-in roster is shared through deployed code. Previously saved browser-specific connections and metadata do not sync to the Vercel domain or other devices. Google Sheets must still be readable without sign-in; authenticated access and account-based synchronization are not implemented.
