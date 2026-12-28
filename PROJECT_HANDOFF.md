# TeamPulse — project handoff

Last updated: December 28, 2026, after the dashboard UI cleanup.

This is the starting point for a new agent session. Read this file, then `README.md`, then the source relevant to the next request. This document records the implementation and verification performed in the original conversation; inspect the live workspace before assuming that deployment, Git, process, or browser state is still the same.

## Latest implementation update — simplified dashboard UI

This section supersedes older descriptions of navigation, demo, management forms, filtering, and browser verification below.

- User requested removal of unnecessary UI tabs and items. Replaced the sidebar layout with a single focused dashboard: small brand/date header, title and Refresh button, three plain summary counts, and four-column table (person, latest KPI date, status, original-sheet link).
- Removed sidebar and duplicate Overview/KPI sheets/Team members views, workspace/profile placeholders, help dialog, decorative charts and promotional text, insight banner, status tabs, search, department filter/column, selection/bulk removal, demo actions, and add/edit/import/delete forms. Removed their unused JavaScript and CSS rather than hiding them. Backend APIs were preserved.
- Preserved all seven built-in connections, existing localStorage metadata/settings, strict age > 3 freshness rule, cached dates on errors, automatic/manual refresh, and original links opening safely in new tabs. Missing dates show a neutral checking status instead of an invented date. Previously saved upload snapshots remain visible and labelled; no upload controls remain.
- `public/index.html`, `public/styles.css`, and `public/app.js` now implement the compact page. System fonts remove external font dependencies. Mobile CSS stacks table rows into cards; keyboard focus, table headings, reduced-motion preference, and live refresh messages are supported.
- Verification: browser JavaScript syntax and `git diff --check` passed. Approved `npm.cmd test` run: **22 passed, 0 failed, 2 skipped** (optional sample workbook absent). Initial sandbox run hit Node `spawn EPERM`. The sample workbook and its lock file were already deleted in the user's working tree at the start of this request; those deletions were not changed.
- Actual browser check on `http://localhost:3140` loaded all seven real Google tabs successfully, displayed latest dates and freshness statuses, and had no captured console errors. Manual Refresh disabled during the request and re-enabled afterward. All seven links have `target=_blank` and `rel=noopener noreferrer`. At verification, four sheets were current and three outdated (7, 10, and 14 days); these are observations for December 28, 2026, not hardcoded data.
- An older server on port 3000 serves current static files but lacks the `/team.js` route in its running backend, causing module loading to fail there. Left that existing process alone and started the current server on port **3140** for verification. A future session should check process/port state and restart the intended development server if needed.
- Updated README. No deployment was performed; redeploy on Vercel to publish the cleanup. Shared roster changes remain code-driven in `public/team.js`.

## Latest implementation update — built-in team connections

This section supersedes the historical demo-first and browser-only roster descriptions below.

- User supplied seven Google Sheet tab links and requested database-free defaults on every browser/device. Implemented in `public/team.js`: Danny Machado (1243406717), Joao Silva (1854242615), Antonio Cruz (2022912166), Luis Dornelas (636593985), Florencia Viale (1917264129), Danila Perez (663005756), Gabriel Leao (1533273961), all in spreadsheet `1o7ir1azRbf2YnFRO3S-Fyghs0Xk9nzLkcTyEyMuN5Xs`.
- New browsers and unavailable/corrupt storage fall back to this real roster, not illustrative data. Existing demos are replaced. Existing real workspaces merge missing tabs once per `TEAM_VERSION`, matching canonical spreadsheet ID + gid and preserving local records/settings. Dashboard edits/removals remain local and survive reloads. Code roster changes require a version bump and redeploy; migrations add missing tabs, not delete/overwrite existing records.
- Defaults: `Date` column, MDY, department `Team`, no invented latest date. Initial dates display `Not checked yet` / `Waiting for sheet data`. Failed refreshes retain connections without a cached date, including across reloads. Existing initial/periodic/manual refresh paths handle all defaults.
- Added `/team.js` to the local static route allowlist. Vercel serves it from `public` without configuration changes. Updated help text and README.
- Verification: `npm.cmd test` passed **24 tests, 0 failures, 0 skips**, including four new roster/migration tests and static module serving. Browser app syntax check passed. Initial sandbox test run hit `spawn EPERM`; the approved run outside the sandbox passed.
- No live sheet-content access or hosted verification was performed for this change. The user reports an existing Vercel deployment; this session changed local code only and did not deploy it. Redeploy to activate the built-in defaults on the hosted site. Google Sheets must remain readable without sign-in under the existing proxy design.
- Bundled names and links are public frontend configuration at the user's request; no sheet contents or credentials were embedded. No database was added.

## What the user asked for

Build a manager-facing website that tracks multiple team members’ KPI Google Sheets and makes two things easy to see:

1. The difference between today's date and the latest date **inside the KPI sheet**. Show **`Outdated since: N days` only when that difference is greater than 3 days**.
2. A clickable link to each original KPI sheet, opening in a new tab.

The user later asked to prepare the app for Vercel and then to document the whole project for future sessions. They have not requested additional features after that preparation.

The user confirmed that the real sources are Google Sheets with these headers:

| Date | Company/Project | Task Type | Task | URL to task | Completed | Notes |
| --- | --- | --- | --- | --- | --- | --- |

Freshness uses the **Date** column. It does not use the Google file's modification timestamp, task-link dates, the Completed column, or upload time.

## Current implementation status

- Working dashboard implemented from an initially empty project.
- Google Sheets connection and Excel/CSV snapshot import implemented.
- Strict greater-than-three-calendar-days rule implemented and tested.
- New-tab original-sheet links implemented.
- Search, department/status filters, sorting, editing, removal, statistics, and team views implemented.
- Browser-local persistence implemented.
- Vercel configuration and standalone function entrypoints implemented.
- **Last complete automated run: 20 tests passed, 0 failed, 0 skipped.**
- Original browser flow was checked, including sample import, persistence after reload, filters, sorting, link attributes, and console errors.
- **No deployment was created by the agent in this conversation. A full Vercel build was not completed.** The build command stopped because no Vercel project settings were linked locally. Do not describe the site as deployed or the hosted build as verified.
- No real team Google Sheet URLs were supplied for end-to-end verification against the user's live sheets. A successful Google CSV response is covered with a mocked upstream in tests.

## Workspace and environment

- Project folder: `F:\kpi-checker`.
- Shell: PowerShell on Windows.
- Node.js: `24.x`, pinned in `package.json` and `.nvmrc`. Last observed executable: `v24.20.0`.
- npm: last observed `11.19.0`.
- Vercel CLI is installed; last observed version `59.11.7`.
- Prefer `npm.cmd` and `vercel.cmd` if PowerShell wrappers fail.
- The tool sandbox previously blocked Node child processes and registry access. Tests passed when run with the execution tool's approved escalation. Do not mistake sandbox `spawn EPERM` for a failing application test.
- At the handoff snapshot, Git existed on branch `master`, latest commit `92e6915` (`Initial Commit`), and the working tree was clean before adding these handoff documents. Earlier in the conversation the folder was not a Git repository; that observation is obsolete. Recheck status before editing and preserve user changes.
- At the snapshot, `.vercel/project.json` did not exist.
- A local server was previously started on port 3000. Its lifetime and loaded source version are not guaranteed across sessions; inspect the process/port before starting or restarting it.
- Postman CLI is available, but the implementation and verification used Node's test runner.

## Architecture and file map

This is plain HTML/CSS/browser JavaScript plus Node.js ESM. There is no React, Next.js, Vite, TypeScript, frontend compiler, or database.

| File | Responsibility |
| --- | --- |
| `public/index.html` | Dashboard shell, navigation, table, connection/edit form, help and confirmation dialogs. |
| `public/styles.css` | Responsive layout, orange/cream/gray styling, sidebar, cards, table, dialogs, reduced-motion support. |
| `public/app.js` | Browser application state, localStorage, rendering, demo data, connections, refresh, filters, sorting, editing, deletion, and toasts. |
| `public/kpi.js` | Shared CSV parsing, date parsing, calendar-day arithmetic, and latest-date selection. Also imported by tests. |
| `public/favicon.svg` | Original TeamPulse mark. |
| `api/sheet.js` | Vercel-compatible Google Sheets CSV proxy. Exports `handleSheet` and default `{ fetch: handleSheet }`. |
| `api/workbook.js` | Vercel-compatible `.xlsx` upload reader. Exports `handleWorkbook` and default `{ fetch: handleWorkbook }`. |
| `lib/http.js` | JSON responses, payload limits, same-origin comparison, and limited streaming upload reads. |
| `server.js` | Local HTTP adapter for static assets and the same serverless handlers. Vercel does not need this listening server. |
| `package.json` / `package-lock.json` | ESM configuration, scripts, pinned Node major, and dependency lockfile. |
| `vercel.json` | Static output, function duration, installation command, and response headers. |
| `.vercelignore` | Excludes sample workbook, tests, local dependencies, env files, logs, and README from CLI uploads. |
| `.gitignore` | Ignores dependencies, Vercel linkage, env files, test output, and logs. |
| `.nvmrc` | Node major 24. |
| `test/kpi.test.js` | Date/CSV logic and supplied workbook regression checks. |
| `test/server.test.js` | HTTP integration checks through the local adapter. |
| `test/functions.test.js` | Standalone function behavior, HTTPS origins, upstream responses, methods, and size limits. |
| `README.md` | User/developer setup and Vercel deployment instructions. |
| `PROJECT_HANDOFF.md` | This context and progress record. |
| `sample-KPI.xlsx` | User-provided reference workbook; preserve it. |

Only runtime dependency: `read-excel-file` (`^9.3.32`, exact installed resolution in lockfile). Uses built-in Node `fetch`, Request/Response, streams, filesystem APIs, and test runner. Fonts are loaded optionally from Google Fonts (DM Sans and Manrope) with fallback fonts; icons are inline SVG.

## Functional behavior

### Adding and managing sheets

- Add form includes team member, role, department, original KPI URL, source type, date-column setting, numeric date format, and optional Excel tab name.
- Team member, department, original link, and date column are required; role is optional.
- The original link must be HTTPS without embedded credentials. For Google sources, the backend additionally requires the canonical Google Sheets URL shape.
- Google Sheets is the default source; **Date** is the default date column; **Month / Day / Year (MDY)** is the form's default date format.
- The form also supports DMY, and ISO dates are recognized independently of that setting.
- Duplicate connections with the same exact original URL and tab setting are rejected. This is not canonical URL deduplication; equivalent Google URLs written differently may still be separate records.
- Each saved sheet has an edit action. A connection can be removed individually or by selecting rows and removing the selection.
- Removing a connection does not delete or edit the original spreadsheet.
- Original-sheet links use `target="_blank"` and `rel="noopener noreferrer"`.
- Navigation includes Overview, KPI sheets, and Team members. These are alternate browser views of the same saved records, not separate databases or accounts.
- Search matches name, role, and department. Department and status filters can be combined. Date sorting toggles oldest/newest; initial ordering is by name.
- Cards display total, up-to-date, and outdated counts. Cards and the review banner can filter the table.

### Freshness calculation — preserve these rules

1. Find the configured column heading case-insensitively, or use explicit headerless notation such as `@A`.
2. Parse dates only in that column, including rows after a located heading. For headerless notation, include the first row.
3. Ignore empty cells, invalid dates, and dates later than today.
4. Choose the latest valid date, regardless of row order.
5. Calculate the difference in **local calendar days** using the viewer's current date, not elapsed hours.
6. Age 0, 1, 2, or 3 → **Up to date**. Age 4 or more → **Outdated since: N days**.
7. A missing heading, no usable dates, or fetch failure must produce an error rather than an invented current status.

The viewer's device supplies today's date and timezone at runtime. Never hardcode the original development date. The age helper avoids daylight-saving/hour-boundary problems by converting local calendar components to UTC day numbers.

Implementation detail: `parseDate()` and `latestDate()` have a **DMY helper default**, while the actual application form and saved connections explicitly pass their format (normally MDY). New callers should pass the format explicitly rather than assume helper and form defaults match.

### Refresh and error handling

- Google Sheets refresh on initial load, every five minutes while the page is visible, when returning to the tab, and through **Refresh all**.
- Dates/statuses rerender every minute, so calendar-day age changes even without a data download.
- A guard prevents overlapping refresh-all operations.
- A failed refresh keeps the last known entry date and displays **Check connection** plus the error. Such sheets count toward total but not either successful freshness category.
- A subsequent successful refresh clears the stored error.
- Upload sources are snapshots; refreshing does not reread a local file. Edit the connection and upload a new export.
- HTML/text platform errors such as 413/504 are converted into readable browser messages instead of blindly attempting JSON parsing.

### Demo behavior

- A new browser starts with eight clearly labelled illustrative team records, five current and three outdated at generation time.
- Demo links explain that they are examples; they do not impersonate real sheet URLs.
- Connecting the first real sheet replaces the illustrative team.
- **Start with your team** clears demo records after confirmation and opens the add form.
- An empty workspace offers **Explore demo** to restore the examples.
- The temporary sample-import entry used in browser testing was removed, and the browser was left showing the labelled demo workspace. Do not interpret those people as the user's real team.

## Data model and persistence

Browser storage key: **`teampulse-workspace-v1`**.

```js
{
  demo: false,
  sheets: [{
    id: 'generated UUID',
    name: 'Example Person',
    role: 'QA Engineer',
    department: 'Quality Assurance',
    url: 'original HTTPS KPI sheet URL',
    source: 'google', // google | csv | xlsx | demo
    column: 'Date',   // or @A, @B, etc. for a headerless export
    format: 'MDY',    // MDY | DMY
    tab: '',         // Excel worksheet name; Google uses gid in the URL
    latest: '2026-12-18',
    checkedAt: 'ISO timestamp',
    error: 'optional last refresh error'
  }]
}
```

The example date above is illustrative. Persisted records contain metadata and the extracted date; the original uploaded workbook/CSV is not stored in localStorage. `error` is absent after success. `checkedAt` is connection/refresh time, not the KPI freshness date.

State is saved in **that browser on that origin**. There is no server database, account, login, synchronization, or global manager workspace. Localhost, Vercel preview URLs, production URLs, and custom domains have separate localStorage. A deployment does not migrate a localhost team list.

## API details

### GET `/api/sheet?url=<encoded original Google Sheets URL>`

- Accepts HTTPS `docs.google.com/spreadsheets/d/<id>/…` URLs without credentials or a nonstandard port.
- Extracts `gid` from the query or fragment, defaulting to `0`. Rejects nonnumeric tab IDs.
- Fetches only the constructed Google `gviz/tq?tqx=out:csv&gid=…` endpoint, rather than fetching arbitrary client-provided hosts.
- Upstream fetch has a 15-second timeout. Browser request timeout is 20 seconds; Vercel function duration is configured to 30 seconds.
- Checks for a successful CSV response. Login HTML or inaccessible sheets return a readable error.
- Success: `{ "csv": "..." }`.
- Failure: JSON `{ "error": "..." }` with 400 for invalid input, 405 for unsupported method, 413 for excessive size, or 422 for source/read failure.
- CSV bytes are decoded incrementally with a shared TextDecoder to preserve multibyte characters across chunks.

### POST `/api/workbook?tab=<optional Excel worksheet name>`

- Raw `.xlsx` bytes, normally `Content-Type: application/octet-stream`.
- Compares a provided Origin header to the actual Request URL's origin, so HTTPS preview/production/custom domains work. Cross-origin uploads are rejected; requests without an Origin header are permitted.
- Enforces upload size from Content-Length and while reading streamed bodies.
- Reads the first worksheet unless a name is provided; converts actual Excel Date values to ISO dates; escapes cell values into CSV.
- Returns `{ "csv": "..." }`. Browser then runs the same date-extraction logic as for Google sources.
- Workbook is processed in memory. No upload file is written to persistent disk by this code.
- Unsupported methods return 405; origin rejection 403; excessive size 413; unreadable/encrypted/invalid workbook or missing tab 422.
- CSV uploads bypass this endpoint and are parsed in the browser.

### Payload and response handling

- Shared limit: **4,000,000 bytes**, defined in `lib/http.js` and matched in the browser file check.
- Limit applies to workbook request bodies, downloaded Google CSV bytes, and serialized JSON responses. Escaping means some CSV strings can hit the response limit before their raw data reaches 4 MB.
- Responses use JSON, `Cache-Control: no-store`, and `X-Content-Type-Options: nosniff`.
- The public site is not an authenticated API. Same-origin checks are not user authentication, and no application rate limiting is implemented.

## Sample workbook and what was learned

The supplied `sample-KPI.xlsx` has one tab (`Sheet1`), 34 data rows, no header row, and MDY date strings in column A. Its latest entry is December 18, 2026.

On the development date, December 28, 2026, it correctly produced **Outdated since: 10 days**. That ten-day result is a historical check, not an expectation for every future real-time run. Tests freeze their comparison date to December 28.

For this particular headerless workbook, select Excel/CSV import, use date column **`@A`**, and keep MDY. For the user's real Google Sheets, use **`Date`** because the user explicitly supplied headers after the sample was inspected.

The file was open in Excel during inspection; an initial ZIP OpenRead attempt encountered a file lock. A read-only FileStream with FileShare.ReadWrite worked, and the installed Excel reader subsequently read it successfully. A `~$sample-KPI.xlsx` Excel lock file may be present; it is not a second input workbook. Do not delete the user's workbook or change its contents as part of website work.

## Running and verifying locally

From `F:\kpi-checker`:

```powershell
npm.cmd ci
npm.cmd start
```

Open `http://localhost:3000`. `PORT` can override port 3000. For automatic Node server restarts:

```powershell
npm.cmd run dev
```

Test command:

```powershell
npm.cmd test
```

The last full run used `node --test` and passed **20 tests**. HTTP integration tests start a temporary server on port **3137** and stop it afterward. Ensure that port is free when diagnosing a startup failure. Source syntax checks also passed for the server, API handlers, and browser app.

Coverage includes the user-provided headers, latest-date selection, exact 3/4-day boundary, future/invalid dates, MDY/DMY/ISO, quoted/multiline/BOM CSVs, missing headings, headerless columns, actual sample parsing, static/404 behavior, disallowed Google URLs, origin validation, invalid Excel, sample HTTP import, standalone fetch exports, HTTPS preview/production/custom origins, mocked Google success/login/timeout responses, chunked upload limits, and JSON response limits.

Two sample regression tests skip when the optional workbook is absent. Browser tests were performed manually through the browser automation tool; there is no checked-in automated browser-test suite.

## Vercel readiness and exact remaining deployment step

`vercel.json` specifies:

| Setting | Value |
| --- | --- |
| Framework | `null` / Other |
| Install | `npm ci` |
| Build command | Empty (no frontend compilation) |
| Static output | `public` |
| Functions | Root `api/*.js`, each using a standalone Web fetch handler |
| Maximum function duration | 30 seconds |
| Node | `24.x` through package.json |
| Required environment variables | None for the current public-sheet features |

Keep the Vercel project root at the repository root, **not** `public`. Do not configure `npm start` as the build command.

The configuration also adds nosniff, frame denial, strict-origin-when-cross-origin referrer policy, and disabled camera/microphone/geolocation permissions. These static response headers were configured; their actual hosted values have not been checked on a deployment.

The last attempted command was:

```powershell
vercel.cmd build --non-interactive
```

It returned **`project_settings_required`** with “No project settings found locally.” This was a missing Vercel project link, not an observed application compilation error. No project settings were fabricated, no Vercel account/project was created by the agent, and no production publish was performed.

When deployment is requested/authorized, sign in and link the intended Vercel project, then build/deploy. The usual user-facing preview command is `vercel` and production command is `vercel --prod` (or `.cmd` versions on PowerShell). For an already linked project, `vercel pull --yes --environment preview` retrieves settings before `vercel build`. Review current CLI output and account/project selection rather than guessing project IDs.

After deploying, verify the root page, a real readable Google Sheet, refresh, the 3-day rule, new-tab original link, readable inaccessible-sheet errors, and optionally an Excel upload. No account credentials are embedded in this repo.

Vercel references used during preparation are linked in `README.md`. Consult current official docs if changing platform configuration.

## Limitations and unimplemented work

- **Private Google Sheets:** no OAuth, service account, or authenticated Sheets API integration. The current Google fetch requires a sheet readable without sign-in. Do not change a user's sharing permissions without authorization. Excel/CSV exports are the implemented alternative.
- **Shared state:** no database or cross-device synchronization. Each browser/origin owns its own localStorage.
- **Accounts and notifications:** no login, manager/team permissions, email reminders, Slack messages, or push notifications.
- **Background jobs:** auto-refresh runs only from an open, visible browser page; there is no cron job or always-on team monitoring service.
- **Imports:** `.xlsx` and CSV only. Older `.xls` must be saved as `.xlsx`; upload snapshots require re-upload to update.
- **Hosted verification:** actual Vercel build, deployment, and live Google Sheet access remain to be verified after project linking and source URLs are provided.
- **Freshness definition:** follows the user's latest-date request; it does not interpret task completion or distinguish a pre-entered past date from a genuinely completed update.
- **Scale:** the app refreshes connected Google Sheets concurrently; pagination, persistent server caching, and application-level rate limiting are not implemented.

These are scope boundaries, not features that have secretly been completed. New work on them should follow the user's next request.

## Guidance for the next agent

- Start with this handoff and `README.md`, then inspect the current Git diff and source. The handoff is a snapshot, not authority over newer user changes.
- Preserve the strict **age > 3** rule, actual sheet-entry-date meaning, original-sheet new-tab links, and user's confirmed headers.
- Use the existing plain-JavaScript workflow unless the requested change justifies a migration.
- Share API logic between local development and Vercel; do not reintroduce two diverging implementations.
- Preserve localStorage data and its schema when possible; add a deliberate migration if a future change requires it.
- Do not expose the sample workbook as a public static file or bundle real team sheet contents into frontend source.
- Do not assume a previously running server has loaded backend edits; restart the correct project process when needed.
- Maintain this file when shipping meaningful functionality, changing deployment state, or discovering a concrete blocker. Update verification claims to match commands actually run.
