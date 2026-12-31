# Time Tracker — Monthly Timesheet

A web application to track working hours per task across a monthly calendar, with Excel export and unit-tested business logic.

![Time Tracker screenshot](./docs/image.png)

## Features

- 🔐 **Login and account creation** with protected routes. The server keeps the session in an `HttpOnly` cookie, so reloading a page does not log you out (see [Sessions](#sessions))
- 🔑 **Change password**: the signed-in user types the current password and the new one twice. A password set here or in create account needs at least 8 characters, and the new one has to differ from the current one
- 📅 **Monthly calendar view** with one column per day of the month
- 🗓️ **Month and year selectors** to navigate between months and years. The years come from the server: up to the current one, starting at the first one with tasks, and at the previous one at the latest
- ✅ **Add, rename and delete tasks** directly in the table
- ⏱️ **Edit worked hours per day** (weekends and national holidays are disabled). The arrow keys change them by a quarter of an hour. Negative hours are not accepted, and the hours are rounded to two decimals when you leave the cell or press Enter
- 🎉 **National holidays**: Spain's common national holidays are blocked like the weekends, with their own color and "(holiday)" in the name of the cell. They come from the server, one list per year (see [National holidays](#national-holidays)). The hours already saved on a holiday are still shown and counted in the totals
- ➕ **Per-task, per-day and grand totals**, recalculated as you type and shown with the decimal separator of the browser's language, like the hour inputs
- 💾 **Save changes** to the backend. All edits (adding, renaming and deleting tasks, and changing hours) stay local until you press **Save**
- ⚠️ **Unsaved changes protection**: you get a warning when you change month, open the yearly summary or the change password page, log out, use the browser's Back or Forward buttons or close the tab with unsaved changes. While a save is in progress, leaving the page is blocked, and closing the tab asks first
- ⏳ **Loading and saving states**: editing, **Save** and the Excel export are only available once the selected month is loaded. A status line, announced to screen readers, says what is going on, with a **Retry** button if the load fails
- 📊 **Export to Excel**: generates a formatted `.xlsx` file of the current month
- 📈 **Yearly summary**: total hours worked in the year and average hours per working day (Monday to Friday, without the national holidays). It shows a dash instead of the figures until the year and its holidays are loaded, with a **Retry** button if the load fails
- 🔔 **Alert notifications** for success and error feedback, announced to screen readers. They are shown at the top, below the header, outside the part of the page that scrolls. They stay until you close them or they are no longer true: nothing disappears on a timer. The one exception is the error of loading the selectable years or the holidays, which some actions on the month close too (see [Saving model](#saving-model))
- 🔌 **Mock / real API switch** via environment variable

## Tech stack

| Technology | Version | Purpose |
|---|---|---|
| [React](https://react.dev/) | 19 | UI framework |
| [React Router](https://reactrouter.com/) | 7 | Routing |
| [TypeScript](https://www.typescriptlang.org/) | 6 | Type safety |
| [Vite](https://vite.dev/) | 8 | Build tool and dev server |
| [ExcelJS](https://github.com/exceljs/exceljs) | 4 | Excel file generation |
| [Vitest](https://vitest.dev/) | 5 | Unit testing |
| [Playwright](https://playwright.dev/) | 1 | End-to-end testing, with [axe-core](https://github.com/dequelabs/axe-core) for the accessibility checks |
| [ESLint](https://eslint.org/) | 10 | Linting |
| [Hono](https://hono.dev/) | 4 | Mock API server |
| [concurrently](https://github.com/open-cli-tools/concurrently) | 10 | Runs the frontend and the mock API with a single command |

## Getting started

### Prerequisites

- Node.js 26, the version in [`.nvmrc`](./.nvmrc) and the one CI uses. The dependencies accept `^22.13.0`, `^24.0.0` or `>=26.0.0` (set by Vitest 5, concurrently 10 and ESLint 10), so Node 20 does not work

### 1. Install dependencies

The frontend and the mock server have separate dependencies:

```bash
npm install
cd server-mock && npm install && cd ..
```

To run the [end-to-end tests](#end-to-end-tests) you also need the browser that Playwright uses. It is downloaded once, outside the repository:

```bash
npx playwright install chromium
```

### 2. Configure environment variables

Copy `.env-example` to `.env`:

```bash
VITE_IS_MOCK=true
```

| Variable | Values | Description |
|---|---|---|
| `VITE_IS_MOCK` | `true` / `false` | `true` uses the mock server. `false` uses the real API (not implemented yet) |

The app has no URL of the API: it asks its own origin for `/api/...`, and the proxy of Vite (`vite.config.ts`, also used by `vite preview`) passes it on to `http://localhost:3001`, so there is no CORS and the session cookie is one of the app. `API_PROXY_TARGET`, set in the terminal that starts Vite, points the proxy somewhere else. A `VITE_BASE_URL` left in an old `.env` is ignored.

> When `VITE_IS_MOCK=true`, the default month is **November 2026** to match the mock data. Otherwise, the current month is used.

### 3. Run the app

Start the frontend and the mock API together with a single command:

```bash
# Frontend at http://localhost:5173 + mock API at http://localhost:3001
npm run dev:all
```

The output of both processes shares the same terminal, prefixed with `web` (frontend) and `api` (mock server).

Or, if you prefer to run them separately, use two terminals:

```bash
# Terminal 1: mock API at http://localhost:3001
npm run start:api-server

# Terminal 2: frontend at http://localhost:5173
npm run dev
```

**Mock credentials:** username `user1`, password `test`. You can also create a new account from the login page. `test` is shorter than the minimum of 8 characters, which only applies to passwords being set, so `user1` can still log in with it. A changed password lasts until the mock restarts.

### 4. Simulate a slow or failing API (optional)

The mock server can delay and fail its responses on purpose, to reproduce race conditions such as responses that arrive in a different order than the requests were sent, or a save that is still pending. They are **off by default** and are turned on with environment variables set in the terminal that starts the mock server (`npm run dev:all` and `npm run start:api-server` both pass them on):

| Variable | Values | Effect |
|---|---|---|
| `MOCK_MAX_DELAY_MS` | A number above 0, e.g. `3000` | Every request to `/api/*` waits a random time between 0 and this value before it is handled |
| `MOCK_FAIL_RATE` | 0 to 1, e.g. `0.5` | Probability that `GET /api/dashboard` fails with a `500` and `{ "error": "Simulated failure" }`. It is applied after the delay, so the failure arrives late too |
| `MOCK_SAVE_DELAY_MS` | A number above 0, e.g. `8000` | `PUT /api/dashboard` waits exactly this long before it is handled, and only that request. The data changes when the wait is over, so a `GET` sent meanwhile still gets the old month, which a random delay on every request can't reproduce. With a value above the timeout of the save (15 seconds), the server still saves after the page gave up waiting |

A missing value, a value that is not a number or one that is 0 or less leaves it off, and a rate above 1 counts as 1. The mock prints a line at startup for each one that is on.

```powershell
# PowerShell
$env:MOCK_MAX_DELAY_MS = "3000"; $env:MOCK_FAIL_RATE = "0.5"; npm run dev:all
# They stay set for the whole terminal session: remove them when you are done
Remove-Item Env:MOCK_MAX_DELAY_MS, Env:MOCK_FAIL_RATE
```

```bash
# Git Bash
MOCK_MAX_DELAY_MS=3000 MOCK_FAIL_RATE=0.5 npm run dev:all
```

To check that old responses are ignored: with the delay on, focus the month select and press ↓ and then ↑ quickly. After a few seconds the table must show the tasks of the month in the title, whatever order the responses arrive in. Then do the same with the failure on: an alert must only appear if the **latest** request fails. The data lives in memory, so restart the mock to reset it.

To check the pending save, set `MOCK_SAVE_DELAY_MS`, change an hour and press **Save**:

- With `8000`, the links to the yearly summary and to change the password, and logout, do nothing until the save ends, and closing the tab asks for confirmation. When it ends, they work again and the month shows the saved value.
- With `20000`, the page gives up after 15 seconds: the alert says that the changes may or may not have been saved, the table keeps what was typed and **Save** can be pressed again. The server does save, 5 seconds later.

## Available scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the development server at `http://localhost:5173` |
| `npm run dev:all` | Start the frontend (`dev`) and the mock API (`start:api-server`) at once, using `concurrently` |
| `npm run build` | Type-check and build for production. It needs the dependencies of `server-mock` installed, as the specs of the mock import `hono` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests with Vitest (watch mode) |
| `npm run test:run` | Run unit tests once (e.g. for CI). Wraps `vitest run` and normalizes the drive letter of the cwd to uppercase, because on Windows a lowercase one (`d:\`) makes Vitest fail. It needs the dependencies of `server-mock` installed, as the specs of the mock import `hono` |
| `npm run test:e2e` | Run the end-to-end tests with Playwright, in Chromium. It builds the app and starts the mock on its own ports (4173 and 3101), so it does not interfere with `dev:all`. See [End-to-end tests](#end-to-end-tests) |
| `npm run start:api-server` | Start the mock API server (`server-mock/`) |
| `npm run typecheck:api-server` | Type-check the mock API with `server-mock/tsconfig.json`. It needs the dependencies of `server-mock` installed |

## Development workflow

Nothing is committed straight to `main`. Every change goes through a branch and a pull request:

1. **Branch** from an up-to-date `main`: `git switch -c <type>/<short-description>`, with the same types as the commit prefixes (`feat/`, `fix/`, `chore/`, `docs/`, `refactor/`). Example: `fix/save-while-loading`.
2. **Pull request** to `main`. If it resolves an issue of the [Backlog](#backlog), write `Closes #N` in its description (with several, the keyword goes before each number: `Closes #4, closes #7`) and remove the issue's line from the Backlog in the same branch. GitHub closes the issue when the pull request is merged. If it only resolves part of the issue, keep both and update the issue.
3. **Green CI**: the `Lint, test and build` check must pass.
4. **Merge**, and then update the local `main` with `git switch main && git pull`.

CI is defined in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml). On every pull request to `main` and every push to `main` it runs `npm ci` (at the root and in `server-mock`), `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` on Linux, with the Node version of `.nvmrc` and the npm cache. Then it installs Chromium (`npx playwright install --with-deps chromium`, not cached) and runs `npm run test:e2e`; if something fails, the Playwright report and the traces are uploaded as an artifact for 7 days. The end-to-end tests are in the same job, so the name of the required check did not change, and a failing one blocks the merge. A new push to a pull request cancels its previous run; runs on `main` are never canceled.

The workflow only reports the result. Blocking the merge is a repository setting: a ruleset on `main` that requires a pull request and the `Lint, test and build` check.

## Project structure

```
├── e2e/                          # End-to-end tests (Playwright), one *.e2e.ts file per area
│   └── support/                  # The shared `test` (resets the mock before each one), helpers and ports
├── playwright.config.ts          # Starts the mock and the built app, and fixes the locale
├── server-mock/                  # Mock API (Hono, in-memory data)
│   ├── src/
│   │   ├── index.ts              # Starts the server: the port and the options of the app
│   │   ├── app.ts                # `createApp()`: the endpoints, with their own data on every call
│   │   ├── auth.ts               # Session required by default, and the check of the expected user
│   │   ├── mock-data.ts          # Initial data (user1) and a fresh copy of it
│   │   ├── api-model.ts
│   │   ├── mappers.ts
│   │   ├── routes.ts
│   │   ├── validations.ts        # Checks of the request bodies
│   │   ├── years.ts              # Years that can be selected
│   │   ├── sessions.ts           # Sessions of the users, in memory, with an optional lifetime
│   │   ├── holidays.ts           # Spain's national holidays, one list per year (from the BOE)
│   │   └── simulation.ts         # Optional random delay and failures (off by default), read from the environment
│   └── tsconfig.json             # Type-check of the mock, without its specs
└── src/
    ├── common/
    │   ├── api/                  # API models shared across pages (each page re-exports them)
    │   ├── components/           # Shared UI: alert, header, footer, load status line, table
    │   ├── context/              # React contexts (see below)
    │   ├── helpers/              # Date utilities (also weekends and holidays), the totals shared by the table and the Excel, the hours formatting, the latest-request tracker and the password rule
    │   └── model/                # Dashboard and holidays view models shared across pages
    ├── core/
    │   ├── router/               # Routes, router and ProtectedRoute
    │   └── session/              # The session: its API calls (same anatomy as a page) and SessionGate
    ├── layouts/                  # AppLayout (header + alerts + content + footer)
    ├── pages/                    # One folder per page
    │   ├── login/
    │   ├── create-account/
    │   ├── change-password/
    │   ├── time-tracker/
    │   ├── yearly-summary/
    │   └── not-found/
    ├── scenes/                   # Page + layout + providers for each route
    ├── App.tsx
    └── main.tsx
```

### Page anatomy

Every page follows the same layered structure:

```
pages/time-tracker/
├── api/
│   ├── api.ts                    # Public API: picks mock or real based on VITE_IS_MOCK
│   ├── api-mock.ts               # Calls the mock server
│   ├── api-real.ts               # Real API (not implemented yet)
│   └── api-model.ts              # Shapes returned by the API (re-exported from @/common/api when shared)
├── components/                   # Page-specific components
├── *.page.tsx                    # Page component (state and orchestration)
├── *.vm.ts                       # View models used by the UI
├── *.mapper.ts                   # API model ⇄ view model conversion
├── *.business.ts                 # Pure logic (calculations)
├── *.excel.ts                    # Excel export: builds the workbook and downloads the file (time-tracker only)
├── *.validations.ts              # Form validations
└── *.spec.ts                     # Unit tests
```

The UI never consumes API models directly. Data always goes through a mapper, so a change in the API only affects the mapper.

## Routing

| Path | Scene | Access |
|---|---|---|
| `/` | `LoginScene` | Public |
| `/create-account` | `CreateAccountScene` | Public |
| `/time-tracker` | `TimeTrackerScene` | Protected |
| `/yearly-summary` | `YearlySummaryScene` | Protected |
| `/change-password` | `ChangePasswordScene` | Protected |
| `*` | `NotFoundScene` | Public |

Protected routes are wrapped in `ProtectedRoute` (`src/core/router/protected-router.component.tsx`), which redirects to `/` when there is no logged-in user. After a load of the page it first asks the server whether there is a session (see [Sessions](#sessions)):

```tsx
<Route
  path={switchRoutes.timeTracker}
  element={<ProtectedRoute><TimeTrackerScene /></ProtectedRoute>}
/>
```

The header (user name, link to change the password and logout) is only shown on the time tracker, yearly summary and change password scenes.

The router is a data router (`createBrowserRouter` and `RouterProvider`), which `useBlocker` needs to stop the browser's Back and Forward buttons (see [Saving model](#saving-model)).

## Sessions

A successful login or sign-up creates a session in the server and sets the `time_tracker_session` cookie (`HttpOnly`, `SameSite=Lax`, without `Max-Age`, so it goes when the browser closes). The session that the browser had stops being valid. The name has the app in it because on `localhost` the cookies are shared by every port. The mock does not set `Secure`, as it only runs on http: a real backend has to.

- **Recovering it.** The user is kept in memory, and after a load of the page the private routes ask `GET /api/me` for it (`SessionGate`, in `src/core/session/`). Meanwhile they show "Checking session…", so the login doesn't flash. A `401` goes to the login; any other failure shows a message with **Retry**. The public routes (`/`, `/create-account` and the 404 page) never ask or wait, so `/` shows the login also with a valid session. An answer that arrives after leaving that screen is ignored.
- **Logout.** The header calls `POST /api/logout` and the user only leaves once the server has answered: otherwise a reload would bring the session back. If it fails, or takes more than 15 seconds, the user stays in, with any unsaved changes, and an alert says so. The server answers with success also for a session that no longer exists, so one can always log out.
- **While logging out** (`isLoggingOut` in `UserContext`), the time tracker can't be edited, saved or exported, and its status line says "Logging out…". It is in that context, and not in the page, because the page can be changed meanwhile: the answer is applied anyway. **In that case the alert of a failed logout is not shown**, as the header that asked for it is gone; the button of the new header is available again. The change password form is not blocked.
- **Logging in while a logout is pending.** Back can lead to the login or to create account before the answer arrives. Until it does, neither form is sent, with Enter or with the button (`aria-disabled`), and both show "Logging out…": the late answer would throw out whoever had just logged in, and its `Set-Cookie` would delete the new cookie. When it ends, well or not, the forms work again with what was typed: after a logout, the header only navigates to the login from a private page.

### Protected API

Every endpoint under `/api` needs a session, except login, create account, logout and the reset of the tests. The protection is the default (`server-mock/src/auth.ts`): a new endpoint, or a path that does not exist, is a `401` unless it is added to the list of public ones. The check runs before the handler, so nothing is validated, read or changed without a session. The user is always the one of the session: a `userId` in the URL is ignored.

A request is authenticated when it arrives. A logout or a reset while a `PUT` is waiting (`MOCK_SAVE_DELAY_MS`) does not stop it; only if the user itself is gone when the wait ends it is a `401`.

### Two tabs

The cookie is shared by every tab. If one shows `user1` and another logs in as `user2`, the requests of the first one carry the session of `user2`: a **Save** would replace the month of `user2` with the one of `user1`, and a change of month would show the hours of `user2` as if they were of `user1`.

So every request with data of a user also says which user the app believes it is, in the `X-Expected-User-Id` header (`getSessionHeaders`). The header never selects any data: if it is not the user of the session, the request is a `409` and nothing is read or changed. Without the header it is a `400`, also for reads, and also for a new endpoint. Only `GET /api/me`, which is how the app learns who the user is, and `GET /api/holidays`, which has no data of users, don't ask for it.

In the old tab:

- A change of month or year empties the table and the month can't be loaded: no tasks, no editing, an alert and **Retry**.
- The yearly summary shows dashes, the alert and **Retry**.
- The year selector keeps the years that it already had.
- **Save** and the change of password fail, and nothing changes.

Logging in as `user1` again in another tab makes everything work, with no reload. The logout of the old tab is not guarded: it closes the session of `user2`.

### A session that ends

A session ends with a restart of the mock, after `MOCK_SESSION_TTL_MS` or with a logout in another tab. Until [#4](https://github.com/antonio06/time-tracker/issues/4) handles the `401`, the next request fails and its alert shows the message of the server: "Your session has ended. Log in again in another tab, then retry". Unsaved changes stay on screen, and after logging in on another tab (`/` shows the login) **Save** works. Reloading the page leads to the login and loses them. A restart of the mock also forgets the new accounts.


## State management

Global state uses the React Context API. Each context is split into two files: `*-context.ts` holds the context and its hook, and `*-provider.tsx` holds the provider component. This keeps Vite's Fast Refresh working.

| Context | Hook | Provided in | Holds |
|---|---|---|---|
| `UserContext` | `useUserContext()` | `RouterComponent` (whole app) | Logged-in user `{ id, name }`, `isSessionKnown` (false after a load of the page, until something says who the user is or that there is none) and `isLoggingOut` |
| `TimeContext` | `useTimeContext()` | `RouterComponent` (whole app) | Selected `month` (1–12) and `year`, shared by the time tracker and the yearly summary |
| `UnsavedChangesContext` | `useUnsavedChangesContext()` | `TimeTrackerScene` | `isDirty` flag for unsaved changes (also as `hasUnsavedChanges()`, which reads it before the next render), and `isSaving` while a save is in flight |

```tsx
import { useTimeContext, useUserContext } from '@/common/context';

const { month, year, setMonth } = useTimeContext();
const { user, setUser } = useUserContext();
```

Each hook returns safe defaults when used outside its provider. For example, `isDirty` is `false`.

`TimeProvider` wraps the router, so the selected month and year are kept when you go from the time tracker to the yearly summary and back. `UnsavedChangesContext` sits above `AppLayout` in `TimeTrackerScene` so that both the page and the header can read it. It stays in the scene so that `isDirty` is reset when you leave the page, just like the page's local state:

```
UserProvider
└── TimeProvider
    └── Router
        ├── TimeTrackerScene
        │   └── UnsavedChangesProvider
        │       └── AppLayout
        │           ├── Header          ← asks for confirmation on logout if isDirty, blocks it if isSaving, and publishes isLoggingOut
        │           └── TimeTrackerPage ← sets isDirty on any edit, resets it after a successful save,
        │                                 sets isSaving while saving, and guards the way to other routes:
        │                                 asks for confirmation if isDirty, and blocks it while saving
        ├── YearlySummaryScene
        │   └── AppLayout
        │       ├── Header
        │       └── YearlySummaryPage   ← reads the year
        └── ChangePasswordScene
            └── AppLayout
                ├── Header
                └── ChangePasswordPage  ← reads the user
```

### Saving model

The time tracker page works like a document: every change is applied to local state only, and pressing **Save** sends the whole month to the server in a single `PUT`. The server replaces all tasks of that month, which also creates new tasks and removes deleted ones. The page then reloads the month from the server.

Every load of the month (the one that runs when the month, the year or the user changes, and the reload after **Save**) goes through the same `loadedTrackerList` function, which registers itself in a `createLatestRequestTracker` (`common/helpers/request-helpers.ts`). Only the response of the latest load is applied: if the month or the year changed in the meantime, or a newer load started, the old response is ignored, and so is its error alert. The effect invalidates whatever is pending when its parameters change and when the page unmounts. The alerts about the save itself are not filtered: they say whether it was saved.

Because **Save** replaces the whole month, saving a table that is empty or belongs to another month destroys data. The page keeps the state of the month on screen (`SheetStatus` in `time-tracker.business.ts`): `loading`, `ready`, `saving` or `error`. Only `ready` means that the tasks are the ones of the server for the month of the title, so it is the only state that allows editing, adding, deleting, saving and exporting, and only while not logging out (`isSheetEditable`):

- When the month, the year or the user changes, the table is cleared and the state goes back to `loading` while rendering, before anything is shown under the new title.
- A failed load stays blocked, with a **Retry** button. The selectors, the links to other pages and logout keep working. **Retry** hides the alert of the failed load.
- While saving, and until the reload that follows arrives, the month can be read but not edited, and the month and the year can't be changed.
- While saving, the page can't be left either: the links to the yearly summary and to change the password, and the browser's Back and Forward buttons, stay on the page and show a warning, logout does nothing (its button is `aria-disabled` and says so in its name), and closing the tab asks for confirmation, also when there were no unsaved changes. Otherwise the request would have no owner: coming back before it ends could load the old month as `ready`, and saving it again would undo the first save. The result of the save is then always shown to the user.
- Every navigation to another route goes through one `useBlocker` in the page, which refuses it while saving and asks first with unsaved changes. The logout clears the user before navigating, so the header decides on its own: once the server has deleted the session, it discards the changes and navigates in the same event, and the blocker reads that before any render (`hasUnsavedChanges`). Closing or reloading the tab is not a navigation of the router: `UnsavedChangesProvider` asks with `beforeunload`.
- The `PUT` gives up after 15 seconds (`AbortSignal.timeout`), so the block can't last forever. A timeout does not say whether the server saved, so it is not treated as a plain failure: the month goes back to `ready`, the changes stay on screen and unsaved, and the alert says they may or may not have been saved. Pressing **Save** again is safe, as the `PUT` replaces the whole month.
- Changing the month or the year closes whatever alert is on screen, as it is about the month being left. A blocked change keeps the month and shows why.
- Alerts have no timer, so the page closes the ones that stop being true: **Save** closes the previous one when it starts, and any local change closes the success message of the save. The Excel export closes nothing, as an error of the save still matters after it.
- The one exception is the error of loading the selectable years or the holidays: a change of month, **Retry** and **Save** close it too, although the years are still missing and the selector only has the one on screen, or the holiday cells are not blocked. It is an accepted limit. The years are asked for again when the page mounts again, and the holidays when the year changes or the page mounts again.

Unavailable buttons use `aria-disabled` and the table inputs `readOnly`, not `disabled`, so they don't lose the focus. As a second line of defense, the server rejects a `PUT` with tasks of another month with a `400`.

One limit of the save is known:

- **A save that timed out can still land late.** The server keeps processing it, so if the user changes something and saves again, the late `PUT` could overwrite the newer one. Closing that needs a version or timestamp of the month on the server ([#39](https://github.com/antonio06/time-tracker/issues/39)).

## National holidays

Spain's common national holidays are not a fixed rule: the BOE publishes them every year (Good Friday moves with Easter, and one that falls on a Sunday may not be in the common list), so they come from the server, with `GET /api/holidays?yearId=` (one list per year, in `server-mock/src/holidays.ts`). Regional and local holidays, and Maundy Thursday, are left out.

- **Format.** A list of `"YYYY-MM-DD"` strings. The view model (`HolidaysVm`, in `src/common/model`) is a `Set` of those same strings, and `getDateKey` (`common/helpers/time-helpers.ts`) builds the key of a `Date` from its **local** date. The dates are never parsed with `new Date("2026-01-01")` or `toISOString`: they work in UTC, and in a time zone behind it they would give the day before.
- **One check for both.** `isNonWorkingDay(date, holidays)` is `isWeekend` or `isHoliday`, so a holiday on a weekend counts once.
- **Time tracker.** A holiday cell is `disabled`, like a weekend, and has its own color (`--color-holiday-background`, with the text of the other unavailable cells at 6.64:1) and `(holiday)` at the end of its name, e.g. `Hours for Task 3 on Thursday, January 1 (holiday)`. The hours that it already has are shown and counted in the totals, which don't know about holidays. The Excel does not mark them either, as it does not mark the weekends.
- **Loading.** The holidays are asked for apart from the month, once per year, with their own `createLatestRequestTracker`. Without them, while they load or if that fails, the month can be edited and no cell is blocked for being a holiday: nothing is lost if one is typed in, unlike saving over a month that is not loaded. A failure shows an alert, and there is no **Retry** for it.
- **Yearly summary.** The holidays are asked for together with the tasks of the year: the average divides by the working days, so without the holidays it would be wrong. If either fails, there is no summary, only the message and **Retry**. `getWorkingDaysInYear(year, holidays)` leaves out the weekends and the holidays, so 2025 and 2026 have 254 working days (261 from Monday to Friday, 7 of which are holidays).
- **A year without a list.** The server answers `404` with `{ error }`, not an empty list: "no holidays" would be a wrong answer that nobody notices and it would change the average. The mock has the lists of 2025, 2026 and 2027, read from the BOE, and a new one has to be added when the BOE publishes it.

## Data model

Defined once in `src/common/api/api-model.ts` and re-exported by the time tracker and the yearly summary. The holidays are a plain `string[]`, as the years are a `number[]`.

```typescript
interface DashboardModel {
  id: number;                     // Task id
  task: string;                   // Task name
  monthId: number;                // 1–12
  yearId: number;
  workedHours: WorkedHoursModel[];
}

interface WorkedHoursModel {
  value: number;                  // Hours worked (e.g. 7.5)
  taskId: number;                 // Id of the task it belongs to
  dateId: number;                 // 0-based day index (0 = 1st of the month)
}
```

## Mock API

The mock server (`server-mock/`) runs on `http://localhost:3001` (or on `MOCK_PORT`, see below), without CORS headers, as the app reaches it through the proxy of Vite. Data and sessions are kept **in memory**: changes are lost when the server restarts. It can also delay and fail its responses on purpose, see [Simulate a slow or failing API](#4-simulate-a-slow-or-failing-api-optional).

Only login, create account, logout and the reset are public. The rest answer `401` with `{ error }` without a valid session, and use the user of the session. Those marked with † also need the `X-Expected-User-Id` header: `400` without it and `409` if it is another user (see [Two tabs](#two-tabs)).

| Method | Endpoint | Body | Response |
|---|---|---|---|
| `POST` | `/api/login` | `{ name, password }` | `{ id, name }` and a new session cookie, or `null` if credentials are wrong (the session, if any, is kept) |
| `GET` | `/api/me` | — | `{ id, name }` of the session |
| `POST` | `/api/logout` | — | `true`, and deletes the session and the cookie. It succeeds also without a session, or with one that no longer exists |
| `POST` | `/api/create-account` | `{ name, password }` | `{ id, name }` and a new session cookie. `400` if fields are missing or the password has fewer than 8 characters, `409` if the user already exists |
| `POST` | `/api/change-password` † | `{ currentPassword, newPassword }` | `true`. `400` with `{ error }` if a password is missing, the current one is wrong, or the new one has fewer than 8 characters or is the current one. Nothing changes if it is rejected. A wrong current password is never a `401`, which is only for the session |
| `GET` | `/api/dashboard?monthId=&yearId=` † | — | `DashboardModel[]` for that month |
| `PUT` | `/api/dashboard?monthId=&yearId=` † | `DashboardModel[]` | `true`. Replaces all tasks of that month (creates, updates and deletes). `400` with `{ error }`, without changing anything, if the body is not a list or a task has a `monthId` or `yearId` different from the query |
| `GET` | `/api/summary?yearId=` † | — | `DashboardModel[]` with every task of that year, used by the yearly summary. `400` if `yearId` is missing or not an integer |
| `GET` | `/api/years` † | — | `number[]` with the years of the year selector, in ascending order and without gaps: from the first year with tasks (the previous year at the latest) to the current year of the server's clock |
| `GET` | `/api/holidays?yearId=` | — | `string[]` with Spain's common national holidays of that year as `"YYYY-MM-DD"`, in ascending order. Only the lists of 2025, 2026 and 2027 exist: `404` with `{ error }` for any other year, and `400` if `yearId` is missing or not an integer |
| `POST` | `/api/test/reset` | — | `true`. Puts the data back as it was when the server started (`user1` and his tasks, no other account, no sessions). **It only exists when the server is started with `MOCK_ENABLE_RESET=true`**, and answers `404` otherwise |

Three more environment variables, read when the server starts and unrelated to the simulation of delays and failures. The last two are for the [end-to-end tests](#end-to-end-tests), which set them themselves:

| Variable | Effect |
|---|---|
| `MOCK_SESSION_TTL_MS` | How long a session lasts, from its creation (using it doesn't extend it). Off by default: a session lasts until the logout or a restart |
| `MOCK_PORT` | Port of the server. It is `3001` if the variable is missing or if it is not a number. A number that is not a valid port (`-5`, `70000`) is not corrected: the server fails to start. The end-to-end tests use `3101`, so they never reach the mock of `npm run dev:all` |
| `MOCK_ENABLE_RESET` | With `true`, registers `POST /api/test/reset`. Off by default, so a normal run has no way to wipe its data |

Example `GET /api/dashboard?monthId=11&yearId=2026`, with the session of `user1`:

```json
[
  {
    "id": 1,
    "task": "Task 1",
    "monthId": 11,
    "yearId": 2026,
    "workedHours": [
      { "value": 0, "taskId": 1, "dateId": 0 },
      { "value": 0.5, "taskId": 1, "dateId": 1 }
    ]
  }
]
```

> ⚠️ The mock is not a real backend: passwords are stored as plain text, there is no limit of login attempts, the cookie has no `Secure` and the body of a `PUT` is barely validated.

## Testing

Unit tests cover the pure logic of the app:

| Spec | Covers |
|---|---|
| `time-tracker.business.spec.ts` | Day labels for the Excel export header, editing the hours of a day (duplicated, missing and out-of-month days), the status message of the month (also while logging out), when it can be edited, when the month or the year can't be changed, when the page can't be left (while saving), when leaving it is stopped (also with unsaved changes), the alert of a save that failed or timed out, which hours are valid (no negative numbers) and the options of the year selector (the years of the server plus the one on screen) |
| `load-status.component.spec.ts` | The status message stays in a live region in every state, and **Retry** is only offered after a failed load and with a retry action (rendered to a string with `react-dom/server`) |
| `time-tracker.excel.spec.ts` | Excel workbook content and styles, file name and file download |
| `time-tracker.mapper.spec.ts` | API model ⇄ view model mapping, also of the years and the holidays (a set of dates, empty if the response is not a list) |
| `row-table.component.spec.ts` | A holiday cell is disabled, says "(holiday)" in its name, keeps its hours and has its own class, also when it falls on a weekend; a weekend is disabled without that; the other days stay enabled (rendered to a string with `react-dom/server`) |
| `yearly-summary.business.spec.ts` | Status message of the year, working days of a year (without the weekends and the holidays, and a holiday on a weekend is not taken off twice), year total (tasks of other years, invalid months and days outside the month are left out, hours on a holiday count) and average hours per working day |
| `summary-list.component.spec.ts` | Without a summary, a dash hidden from screen readers instead of each figure; a year with no hours still shows zeros; busy only while loading (rendered to a string with `react-dom/server`) |
| `yearly-summary.mapper.spec.ts` | API model → view model mapping of the tasks of the year and of the holidays |
| `totals-helpers.spec.ts` | Totals per task, per day and per month, shared by the table and the Excel export |
| `time-helpers.spec.ts` | Days of the month, day labels, weekend detection, the key of a date (`YYYY-MM-DD`, from the local date) and the holidays: a holiday, and a non-working day (weekend or holiday, the same day counted once) |
| `common-helpers.spec.ts` | Month names and hours formatting in `en-US` and `es-ES` (two decimals, half away from zero on the decimal value, no `-0.00`, no thousands separator), and that `formatHours` builds its formatter once, with the default locale of the runtime. `roundHours`: the same rounding rule as `formatHours` but returning a number, in any locale of the machine (no `-0`, no thousands separator) |
| `request-helpers.spec.ts` | Latest-request tracker (`createLatestRequestTracker`): only the latest request counts, also when the responses arrive out of order, and invalidating the pending ones. `readJsonResponse`: an HTTP error becomes a rejection with the `error` of the body or the status. `isTimeoutError`: true for the reason of an `AbortSignal.timeout` that fired, false for a manual abort, a network or HTTP error and anything that is not an error. `getSessionHeaders`: the header with the expected user |
| `time-tracker/api/api-mock.spec.ts`, `yearly-summary/api/api-mock.spec.ts`, `change-password/api/api-mock.spec.ts` | No `userId` in the URL: the requests for data of a user carry it in the header, and the holidays don't |
| `server-mock/src/app.spec.ts` | The endpoints of the mock, called in memory with `app.request()` (no port is opened): login, create account, dashboard (`GET`, `PUT` and its `400`), summary, years, holidays (and the `404` of a year without a list), change password and the reset, which only exists when enabled. Also that every `createApp()` has its own data, and the simulation: the failure of `GET /api/dashboard`, the pending `PUT` that leaves the old month visible, and the delay (with fake timers). And the sessions: the cookie, its renewal, `/api/me`, the logout (also of a session that no longer exists), the lifetime and the reset. And the protection: `401` on every endpoint without a session or with an expired one, also on a path that does not exist, and before looking at the body; the `409` and the `400` of the header; the data of another user can't be read or changed by sending their `userId`; and a user that disappears during a request |
| `server-mock/src/sessions.spec.ts` | The session store: one token per session, deleting, clearing and expiring, and reading `MOCK_SESSION_TTL_MS` |
| `session/api/api-mock.spec.ts` | `getMeMock` returns `null` on a `401` and rejects any other error; `logoutMock` posts and rejects a failure |
| `session.mapper.spec.ts`, `session.business.spec.ts` | User API model → user of the context, and the messages of the session check |
| `protected-router.component.spec.ts` | The page for a user, the session check when it is not known yet, neither of them when there is no user (rendered to a string with `react-dom/server`) |
| `server-mock/src/simulation.spec.ts` | `readSimulation`: everything off without variables, a value that is not a number or is 0 or less leaves it off, a failure rate above 1 counts as 1, and it does not read `process.env` on its own |
| `server-mock/src/validations.spec.ts` | The tasks of a `PUT` must belong to the month and the year of the query. A password needs at least 8 characters and to be a string. A password change needs both passwords, the right current one, checked first, and a new one long enough and different |
| `server-mock/src/years.spec.ts` | Years that can be selected: without gaps, from the first one with tasks to the current one, always with the previous one |
| `server-mock/src/holidays.spec.ts` | Holidays of a year: the ones of 2026 from issue #8, `undefined` (not an empty list) for a year without one, real dates of their own year in ascending order and without repeats, and a copy that can't change the list |
| `server-mock/src/mock-data.spec.ts` | `getInitialWorkers`: `user1` with his tasks, the same data on every call, and a copy that nothing done to it can reach (what the reset of the end-to-end tests relies on) |
| `alert.business.spec.ts` | ARIA role of an alert: `status` for a success message, `alert` for an error or a warning |
| `alert.component.spec.ts` | Both live regions of `Alert` stay mounted and empty without a message, and the message goes into the one of its type. The close button has an accessible name, sits outside the regions and is only offered with a message (rendered to a string with `react-dom/server`) |
| `header.component.spec.ts` | The logout is a button with an accessible name and its icon is decorative. While saving or logging out it is `aria-disabled` and its name says why; otherwise it has no `aria-disabled`. There is a link to change the password, marked with `aria-current` only on that page (rendered to a string with `react-dom/server`) |
| `app-layout.spec.ts` | The slot of the alerts is after the header, before the content and outside `main`, which is what scrolls (rendered to a string with `react-dom/server`) |
| `unsaved-changes-provider.spec.ts` | `hasUnsavedChanges` returns the new value before the next render, as the logout and the route blocker need (rendered to a string with `react-dom/server`) |
| `login.validations.spec.ts` | Login form validation |
| `login.mapper.spec.ts` | User API model → view model, and login credentials view model → API model |
| `create-account.validations.spec.ts` | Create account form validation, with the minimum length of the password |
| `create-account.mapper.spec.ts` | User API model → view model, and account credentials view model → API model (`confirmPassword` is not sent) |
| `change-password.validations.spec.ts` | Change password form validation: required fields, minimum length, different from the current one and matching repetition |
| `change-password.mapper.spec.ts` | Form view model → API model (`confirmPassword` is not sent) |
| `password-helpers.spec.ts` | The minimum length of a password, shared by create account and change password |

```bash
npm run test        # watch mode
npm run test:run    # single run
```

`describe`, `it`, `expect`, `vi`… are globals. Their types (`vitest/globals`) are only in `tsconfig.test.json`, which includes the `*.spec.ts` files of `src/` and `server-mock/src/` and extends `tsconfig.app.json`. `tsconfig.app.json` excludes the specs, so app code can't use them. `tsconfig.json` references both, so `npm run build` type-checks the specs too.

### End-to-end tests

They drive the real app in Chromium with [Playwright](https://playwright.dev/), against the mock. They live in `e2e/`, in files that end in `.e2e.ts` (not `.spec.ts`, which Vitest picks up), and `npm run test:e2e` runs them. Download the browser once first: `npx playwright install chromium`.

Nothing has to be started by hand. `playwright.config.ts` starts the mock on port 3101 (with `MOCK_ENABLE_RESET=true`), builds the app with `VITE_IS_MOCK=true` into `dist-e2e`, serves it on port 4173 and stops both when the run ends. The ports are not the ones of `npm run dev:all` (3001 and 5173), and an existing server is never reused, so the tests can't change the data of a mock you are using. The mock of the tests also gets `MOCK_MAX_DELAY_MS`, `MOCK_FAIL_RATE`, `MOCK_SAVE_DELAY_MS` and `MOCK_SESSION_TTL_MS` set to `0` (off), and the preview gets `API_PROXY_TARGET` so that `/api` reaches that mock: the process would otherwise inherit the ones left in your terminal (see [Simulate a slow or failing API](#4-simulate-a-slow-or-failing-api-optional)) and tests with nothing wrong would fail. The app is built instead of run with the dev server because in development StrictMode loads everything twice, and Vite may reload the page when it finds `exceljs` (a dynamic import) in the middle of a test (this second one is deduced from how Vite works, not reproduced).

| File | Covers |
|---|---|
| `access.e2e.ts` | Login (valid, wrong and empty), create account (valid, passwords that do not match, password too short, existing user), protected routes without a user, the 404 page, logout and that Back does not bring the session back, and the `HttpOnly` cookie |
| `session.e2e.ts` | A reload keeps the user, and not after a logout; the public routes show even when `/api/me` fails; a private one shows "Checking session…" (not the login) and offers **Retry**; a late answer is ignored; logging in again after a logout allows editing; logout of a forgotten session, a failed one, and the block while it is pending, also after changing page and on the login and create account forms. With two tabs: another user logs in and the old tab can't save over their month or show their data; and after the session is gone, the changes stay and are saved once logged in again |
| `change-password.e2e.ts` | A change after which only the new password works, a wrong current password, the rules of the form (nothing is sent), the current password as the new one, a second submit while the first is pending, and the confirmation of leaving the time tracker by the header link with unsaved changes |
| `time-tracker.e2e.ts` | The tasks and totals of a month, month and year selectors, weekends disabled, national holidays disabled (with their hours still shown and counted, also on a weekend, and per year), totals recalculated while typing, rounding to two decimals when leaving a cell, the arrow keys, **Save** and persistence, adding and deleting a task, the warning of changing month or year with unsaved changes, the confirmation of leaving by the link, the logout and Back with unsaved changes, and the name of the Excel file |
| `yearly-summary.e2e.ts` | Total and average of 2026 and 2025 (the average without the holidays), a saved change (and not an unsaved one), and the way back keeping the year |
| `loading-states.e2e.ts` | With `page.route`: a response that arrives after a newer month is ignored, also when it fails; nothing can be done while a month loads (and no `PUT` is sent); a month that failed to load stays blocked until **Retry**; holidays that failed to load show an alert and do not block the month; while saving, the month, the link to the summary and the logout are blocked and a second **Save** is ignored; a rejected save keeps the changes |
| `accessibility.e2e.ts` | [axe-core](https://github.com/dequelabs/axe-core) (WCAG 2.0, 2.1 and 2.2, levels A and AA) on the login (also with an error on screen), create account, time tracker, yearly summary, change password and the 404 page. An automatic check only finds part of the problems: it does not replace trying the pages with a keyboard and a screen reader |

How they are written:

- **Selectors.** `getByRole`, `getByLabel` and `getByText`, so a test also fails when a control loses its accessible name. The exceptions are `getByPlaceholder` for the fields of the login and create account forms, which have a placeholder and no label, and CSS where a role gives no name. There are two such cases. The cards of the yearly summary are a `<dl>`: the role of a `<dt>` (`term`) takes no name from its content, so the label is found by its text and its value is the `<dd>` next to it (`locator('dl > div')` and `locator('dd')`). The options of the year selector are read all at once with `locator('option')`, to compare the whole list in one assertion.
- **One worker, and a reset.** The mock keeps its data in memory, so the `test` of `e2e/support/test.ts` calls `POST /api/test/reset` before every test and they run one at a time. Every test also starts with a new browser context, without a session cookie, so it logs in through the form.
- **Fixed locale.** The browser runs in `en-US`: the totals follow the language of the browser, so the expected numbers (`141.20`, `1859.20`…) don't depend on the machine. They are calculated from `server-mock/src/mock-data.ts` with the rules of the app, not copied from this README.
- **Held and failed responses.** `page.route` holds a response until the test lets it through (`createGate`), or answers with an error. Playwright treats `aria-disabled` as disabled and would wait for the button, so a test that clicks an unavailable control, as a user can, uses `{ force: true }`.
- **Dialogs.** The `window.confirm` of unsaved changes is answered with `answerNextDialog`, which gives back its message.
- **Navigations inside the app.** After clicking a link or a button that changes the page, wait for something that only the new page has, such as its heading, before interacting with it. React Router renders the navigation in a transition (`React.startTransition`), so the URL changes before the screen does and `toHaveURL` is not enough. A locator that also matches the previous page (the login and create account forms share their placeholders) would act on the old one.

Not covered: Firefox and WebKit, the 15 second timeout of the save (it would need `page.clock`), the warning when closing the tab (`beforeunload`), and the exact list of years (the server adds the current year of its clock, so the test only checks that 2025 and 2026 are in it).

## Path aliases

`@/` points to `src/`, configured in `tsconfig.app.json` (`paths`, no `baseUrl`) and resolved by Vite's native `resolve.tsconfigPaths` option (enabled in `vite.config.ts`):

```typescript
// ❌ Relative path
import { Header } from '../../../common/components/header';

// ✅ Alias
import { Header } from '@/common/components/header';
```

## Gotchas

- **Months are 1-based** (1 = January) everywhere in the app and the API, unlike JavaScript's `Date.getMonth()`, which returns 0–11.
- **`dateId` is 0-based**: `dateId: 0` is the 1st of the month.
- **New tasks** should have one `workedHours` entry per day. Use `createEmptyTrack(getDaysInMonth(month, year).length, month, year)`. The table and editing no longer depend on it: each row renders one cell per day of the month, and `updateTaskHoursByDay` creates the entry of a missing day.
- **The holidays come from `GET /api/holidays`, as `"YYYY-MM-DD"` keys.** Never hardcode them, and never read a date from its string with `new Date("2026-01-01")` or `toISOString`: they are UTC, and in a time zone behind it they give the day before. Use `getDateKey`, which uses the local date, and `isNonWorkingDay` instead of checking `isWeekend` and the holidays apart.
- **Task ids for new tasks are generated on the client** (`Date.now() + Math.random()`). That's fine for the mock, but a real backend should assign ids when saving.
- **The output of `formatHours` depends on the machine**: it uses the default locale of the runtime (the browser's, in the app), so `1.5` is `1.50` or `1,50`. Specs must not compare it with a fixed string: use `createHoursFormatter('en-US')` or `createHoursFormatter('es-ES')`.
- **Searching with `rg` from Git Bash on Windows can silently find nothing.** `rg` is a native `.exe`, and MSYS turns arguments that start with `/` or `@/` into Windows paths before passing them: `rg "@/common/api" src` actually searches for `@C:/Program Files/Git/common/api`, so it finds nothing and reports no error. Prefix the command with `MSYS_NO_PATHCONV=1` (or use your editor's search). Arguments that only contain a slash, like `src/pages` or `from '@/pages`, are not converted.
- **`npm audit` reports `exceljs`, `unzipper` and `uuid`, and that is accepted** ([#42](https://github.com/antonio06/time-tracker/issues/42), checked on 2026-12-21). `unzipper` has a Zip Slip advisory ([GHSA-2756-j7rr-9464](https://github.com/advisories/GHSA-2756-j7rr-9464)), `uuid` a missing bounds check ([GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq)), and `exceljs` is listed for depending on them. There is no fix to take: `exceljs` 4.4.0 is the latest version, and the one `npm audit` suggests, 1.7.0, is a downgrade to an old major. They don't reach users:
  - The app only loads `exceljs` in the browser, where Vite takes its prebuilt `dist/exceljs.min.js`. Neither that file nor the built chunk mentions `unzipper`. This is only a search by name: `npm audit` does not see what the prebuilt file bundles.
  - `exceljs` uses `unzipper` in its streaming reader for Node (`unzip.Parse`), which the project does not use. In Node, only `time-tracker.excel.spec.ts` imports `exceljs`, to build a workbook in memory.
  - `exceljs` only calls `uuid.v4()`, without a buffer. The advisory is about `v3`, `v5` and `v6` with one.

  `overrides` were ruled out: the patched versions (`unzipper` 0.12.5, `uuid` 11.1.1) are outside the ranges `exceljs` asks for (`^0.10.11`, `^8.3.0`), and forcing them would change an unmaintained library in paths that can't be tested in the browser.

  Check again if `exceljs` is ever used in Node or with files uploaded by users, if it publishes a new version, or if `npm audit` lists something else. The list also changes when GitHub edits an advisory, without any change here.

## Backlog

The full description of each item is in its GitHub issue. This list only has one line per open issue.

- [ ] Add sessions and protect the API ([#4](https://github.com/antonio06/time-tracker/issues/4))
- [ ] A save that timed out can still reach the server after a newer one ([#39](https://github.com/antonio06/time-tracker/issues/39))
- [ ] Recover a forgotten password with a temporary key sent by email ([#45](https://github.com/antonio06/time-tracker/issues/45))
- [ ] The first end-to-end run on a cold machine times out and has to be repeated ([#50](https://github.com/antonio06/time-tracker/issues/50))
- [ ] Redirect from the login and sign-up pages when there is already a session ([#54](https://github.com/antonio06/time-tracker/issues/54))
- [ ] Logging out from an outdated tab closes the session of another user ([#56](https://github.com/antonio06/time-tracker/issues/56))
- [ ] A tab keeps showing the previous user after another one logs in ([#57](https://github.com/antonio06/time-tracker/issues/57))

## Work log

### 2026-12-30
- The API requires the session and takes the user from it (`feat/protect-api`), part 2 of [#4](https://github.com/antonio06/time-tracker/issues/4). How it works is in [Protected API](#protected-api), [Two tabs](#two-tabs) and [A session that ends](#a-session-that-ends). The issue stays open and its Backlog line stays: a `401` is not handled yet (part 3).
  - **Decisions** (Antonio): the two tabs are solved with the `X-Expected-User-Id` header, sent also on reads, instead of a key per session or only warning in the client; and a `PUT` authenticated on arrival is saved even if the session ends while it waits. Mine, approved with the plan: the holidays require the session but not the header, and until part 3 the message of the server says what to do on a `401`.
  - **Server.** `auth.ts`, protected by default. `userId` is gone from the URLs. A user that disappears while a `PUT` or a change of password waits is a `401`, instead of the `false` and the `404` that there were.
  - **Client.** Only the `api-mock.ts` of the three pages and `getSessionHeaders`: the pages and the signatures of the API did not change.
  - **Tests.** 38 files and 347 unit tests (before, 35 and 310), and 3 end-to-end tests with two tabs in `session.e2e.ts`.
  - **End-to-end.** Antonio ran them on 2026-12-30: 77 of 77 on the first run (before, 74), in 2.4 minutes.
  - **Browser.** Antonio checked it in Chrome on 2026-12-31.
    - Two tabs, reading: with `user1` in tab A and the session of `user2`, changing month in A shows the alert of another user, an empty table, the buttons disabled and **Retry**. After logging in as `user1` in tab B, **Retry** loads the month.
    - Two tabs, saving: with the session of `user2`, **Save** in A is rejected with the same alert and the change is kept. After logging in as `user1` in B, **Save** works.
    - With `MOCK_SESSION_TTL_MS=20000`, **Save** after the session expired shows "Your session has ended…" and keeps the change. After logging in on B, **Save** works.
  - **Review.** The `code-reviewer` found no errors of behavior. Its two warnings, both about the documentation, were applied: the `new-page` skill did not mention the list of endpoints without the header, and `auth.ts` was missing from [Project structure](#project-structure). There was no second review.
  - **Found on the way**, recorded and not fixed: the logout of an outdated tab closes the session of the other user ([#56](https://github.com/antonio06/time-tracker/issues/56)), and that tab keeps showing the previous user ([#57](https://github.com/antonio06/time-tracker/issues/57)). Both were deduced from the code. [#57](https://github.com/antonio06/time-tracker/issues/57) was then seen in the browser check above: tab A still showed `user1` in the header with the session of `user2`. [#56](https://github.com/antonio06/time-tracker/issues/56) has not been reproduced.
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass.

### 2026-12-28
- Sessions in the mock, with an `HttpOnly` cookie, recovered after a reload (`feat/server-sessions`), part 1 of [#4](https://github.com/antonio06/time-tracker/issues/4). How it works is in [Sessions](#sessions). The issue stays open and its Backlog line stays: the API does not require the session yet (part 2) and a `401` is not handled (part 3).
  - **Decisions** (Antonio): a failed logout keeps the user in, with an alert; `/` shows the login also with a session (redirecting is out of this part); only the private routes wait for `/api/me`; and `isLoggingOut` lives in `UserContext`. The plan had it in `UnsavedChangesContext`, which only the time tracker provides: changing page during a logout would have left a new page that allowed editing and saving.
  - **Mock.** `sessions.ts`, `GET /api/me`, `POST /api/logout` and `MOCK_SESSION_TTL_MS`. The reset forgets the sessions. `cors()` is gone.
  - **Same origin.** A proxy in `vite.config.ts`, the calls use `/api/...` and `VITE_BASE_URL` no longer exists. With the mock down, an error is now a status from the proxy instead of "Failed to fetch".
  - **Client.** `src/core/session/` (new folder), `SessionGate` inside `ProtectedRoute`, the logout of the header and its alert, which `AlertSlotProvider` shows in the usual slot.
  - **Review.** The `code-reviewer` found one error: going Back to the login during a slow logout and logging in again, the late answer threw the new user out and could delete their cookie. Fixed, as Antonio decided, by not sending the login and create account forms while logging out. Comparing the user when the answer arrives would not have saved the cookie. Found by reading the code, not reproduced in a browser.
  - **Redirecting** from `/` and `/create-account` with a session was left for later ([#54](https://github.com/antonio06/time-tracker/issues/54)).
  - **Tests.** 35 files and 310 unit tests (before, 30 and 272).
  - **End-to-end.** Antonio ran them after the mock and the proxy: 60 of 60 on the first run (before, 59), with 29.4 s in the first test, close to its 30 s ([#50](https://github.com/antonio06/time-tracker/issues/50)). Then, on 2026-12-28, with the ones of the client (`session.e2e.ts`, 14): 74 of 74 on the first run, in 2.0 minutes.
  - **Browser.** Antonio checked it in Chrome on 2026-12-30.
    - A reload on `/time-tracker` keeps the session, and the cookie is `HttpOnly` and `SameSite=Lax`.
    - With the network throttled to 3G, the logout shows "Logging out…" and blocks the table. Going Back, the login shows the message and the greyed button.
    - With the server stopped, the logout fails with "Status 502", the user stays in and the unsaved change is kept. With the server running again, the logout works and `/time-tracker` leads to the login.
    - With `MOCK_SESSION_TTL_MS=10000`, a reload after that time leads to the login.
    - With `MOCK_SAVE_DELAY_MS=20000`, the `PUT` is canceled after 15 s and the alert shows. After a reload the change is saved, also through the proxy.
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass.

### 2026-12-23
- The mock exports `createApp()` (`refactor/mock-create-app`), part 0 of [#4](https://github.com/antonio06/time-tracker/issues/4). It changes nothing for the user: it only lets the endpoints be tested in memory, with `app.request()` and no port, which the next parts (sessions and a protected API) need to test "no session → 401" per endpoint. [#4](https://github.com/antonio06/time-tracker/issues/4) stays open and its Backlog line stays.
  - **Plan for #4**, agreed with Antonio: 0, this refactor; 1, sessions with an `HttpOnly` cookie, `GET /api/me`, `POST /api/logout`, the Vite proxy and recovering the session on reload; 2, the API requires the session and the `userId` comes from it; 3, a `401` goes to the login, with a decision for the unsaved changes. Part 3 is not optional: redirecting on any `401` would otherwise drop them. Sessions will optionally expire with `MOCK_SESSION_TTL_MS`, off by default. Removing `cors()` goes in part 1, once the proxy makes every request same-origin.
  - **The move.** The endpoints went from `index.ts` to `createApp(options)` in the new `app.ts`, and the data of the users (`workerDataListCopy`) lives inside it: every app has its own, so a test starts from the initial data. `index.ts` only reads the port and the environment, creates the app and calls `serve`. Checked that the routes are the same: every line of the old `index.ts`, with the indentation stripped, is in `app.ts` or the new `index.ts`, except those of the simulation and the comment of the reset (the lines that were meant to change).
  - **Options.** `{ simulation, enableReset, logRequests }`, all off by default, so a test never inherits the `MOCK_*` variables of your terminal (a `MOCK_MAX_DELAY_MS` left there would have slowed every test down). `index.ts` turns on `logRequests`, and `MOCK_ENABLE_RESET` becomes `enableReset`.
  - **Simulation.** `simulation.ts` no longer reads `process.env` when it is imported: `readSimulation(env)` takes the variables as a parameter, and the three middlewares are factories (`createRandomDelay`, `createRandomFailure`, `createDelaySave`) that receive their value. The parsing rules are the same: missing, not a number or 0 or less is off, and a rate above 1 counts as 1. The messages at startup are the same too (`logSimulation` now receives the simulation).
  - **Tests.** `simulation.spec.ts` (6, it had none) and `app.spec.ts` (34), which describe what the endpoints already did: login, create account, `GET` and `PUT` of the dashboard (also the `400` of another month and of a body that is not a list, and that the rest of the year is kept), summary, years, holidays, change password and the reset. Three of them cover the wiring of the simulation with fake timers: the failure only reaches `GET /api/dashboard`, a `GET` sent during a pending `PUT` sees the old month, and the delay does not reach the preflight. Before reordering `cors()` and the delay by hand, that last test passed; with them swapped it failed (by timeout, as the preflight no longer arrives), and the order was put back. That gives 30 files and 272 unit tests (before, 28 and 232).
  - **Type-check.** The specs of `server-mock` are compiled by the `tsc -b` of the root, which now also loads the types of `hono`: `skipLibCheck` was enough. It found that `app.request()` is typed `Response | Promise<Response>`, so the helper of the spec is `async`. As `app.spec.ts` imports `hono`, `npm run build` and `npm run test:run` now need the dependencies of `server-mock` installed too, not only `npm run typecheck:api-server`: with just `npm install` at the root they fail. "Getting started" and the CI already install both.
  - Docs: the Project structure and the Testing table of the README, the rule of the endpoints in `CLAUDE.md` (they live in `app.ts`) and the `new-page` skill.
  - **Run by Antonio:** 59/59, on the third attempt, with Chrome open on video sites and webmail (see [#50](https://github.com/antonio06/time-tracker/issues/50)).
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass.

### 2026-12-22
- Updated the README screenshot once more (`docs/readme-screenshot-holidays`; no code changes). The new one shows November 2026 with the national holiday of the 1st in its own color. It replaces `docs/image.png` with the same path and name, so the README link did not change.
- Spain's national holidays are blocked like the weekends (`feat/national-holidays`, [#8](https://github.com/antonio06/time-tracker/issues/8)). The table disables them with their own color, and the yearly average leaves them out. How it works is in [National holidays](#national-holidays).
  - **Decisions** (Antonio): the Excel does not mark holidays, as it does not mark weekends; and a year without a list is a `404` with `{ error }`, not an empty list. Mine, approved with the plan: the dates go as `"YYYY-MM-DD"` strings, the view model is a `Set` of them in `common/model`, the holidays of the time tracker load apart from the month (like the years) and the ones of the summary load with its tasks, and the name of a holiday cell ends in "(holiday)", also on a weekend.
  - **Server.** `GET /api/holidays?yearId=` (`holidays.ts`, `index.ts`, `routes.ts`): `400` if `yearId` is missing or not an integer, `404` for a year without a list. `holidays.spec.ts` (4).
  - **Lists.** 2026 is the one of the issue, and Antonio checked it against the BOE (BOE-A-2025-21667, Resolución de 17 de octubre de 2025). 2025 (BOE-A-2024-21316) and 2027 (BOE-A-2026-21254) were read from the text of the BOE by a subagent, twice, and the second reading, which asked for the rows as they are in the annex, agreed with the first. The annex is flattened text, so which community has which code is uncertain for a few rows, but the national rows do not depend on that. Maundy Thursday is left out, as in the list of 2026.
  - **Sundays.** The annexes of 2025 and 2027 have no row for the national holidays that fall on a Sunday (October 12, 2025 and August 15, 2027), only a "Lunes siguiente" one for some communities. The list of 2026 does have November 1, which is a Sunday, and leaves out December 6, which also is, and that is what the BOE of 2026 says: there is no fixed rule for the holidays that fall on a Sunday, so each list copies the annex of its year. A first comment in `holidays.ts` said that a Sunday holiday is left out, which was wrong for 2026, and it was corrected. It changes nothing for the average or for what can be edited, as a Sunday is blocked anyway: only the color and the "(holiday)" of that one cell. It is the one that shows in the default month of the mock.
  - **Helpers.** `getDateKey`, `isHoliday` and `isNonWorkingDay` in `time-helpers.ts`, with 10 tests. `isWeekend` stays. The totals did not change: the hours of a holiday already counted, as those of a weekend do.
  - **Table.** `holidays` goes from the page through `TimeTable` and `BodyTable` to `RowTable`, which disables the cell with `isNonWorkingDay`, adds "(holiday)" to its name and a class to the `<td>`. `--color-holiday-background` is `#ffe69c`: the text of the other unavailable cells, `#495057`, has 6.64:1 on it (WCAG formula, computed with a one-line script; the first color I tried, `#fff3cd`, was 7.38:1 but only 1.11:1 against the white of the weekends). `row-table.component.spec.ts` (7).
  - **Time tracker page.** A second effect, by year, with its own `createLatestRequestTracker`, like the one of the years. A failure shows "Error loading holidays: …" and blocks nothing.
  - **Yearly summary.** `Promise.all` of the tasks and the holidays: if either fails, there is no summary and **Retry** reloads both. 2025 and 2026 go from 261 to 254 working days, so the averages change from 7.42 and 7.12 to **7.62 and 7.32**, and after the edit of the end-to-end test from 7.13 to 7.33. They were computed with a read-only script over `mock-data.ts` and `holidays.ts` that also gives the old figures: the ones it gave for before matched the old tests.
  - **Limits.** While the holidays load, or if that fails, their cells can be edited, and there is no **Retry** for them: they are asked for again when the year changes or the page mounts again. A change of month, **Retry** and **Save** close their error alert, like the one of the years. The holiday is shown by its color and its name, with no other visual mark. Only the common national ones, with no names. The mock needs a new list when the BOE publishes it, or the year gets a `404`: 2028 will, and the selector will offer it from January 1, 2028.
  - **Tests.** 28 files and 232 unit tests (before, 26 and 202). The page has no component test, so the effect of the holidays is only covered by the end-to-end tests.
  - **End-to-end.** Updated: the figures of the summary, the weekend test (it uses November 8, as November 1 is now a holiday), and 4 new tests: a holiday keeps its hours and its total, a holiday on a weekend, the holidays of the selected year, and a failure of the holidays that does not block the month. Antonio ran them (Claude does not start servers): **59 of 59** (before, 55), on the second run. The first one failed because of the cold start that he gets on his machine every time (see the known limit of 2026-12-18); which test failed was not recorded. Antonio asked to record that cold start as an issue, with a warm-up in a `globalSetup` as the proposal and no higher timeouts: [#50](https://github.com/antonio06/time-tracker/issues/50). The cause is not found yet, only what the 30 seconds of the first test include.
  - **Browser.** Antonio checked it in Chrome.
    - January 2026: the 1st is disabled, with the tint and its 4,5, Friday the 2nd can be edited and the total stays at 115,00.
    - December 2026: the 8th and the 25th are blocked.
    - Yearly summary of 2026: 1859,20 and 7,32.
    - With `/api/holidays` blocked in DevTools, "Error loading holidays" shows, and the month loads and can be edited.
    - Not checked by hand: the yearly summary of 2025, changing the year quickly with `MOCK_MAX_DELAY_MS` (the page has no component test, so that effect has no test at all) and a screen reader.
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass, and so does `npm run test:e2e` (59 of 59, see above).
- Updated the README screenshot again (`docs/update-readme-screenshot`; no code changes). The new one shows the current app, with the "Change password" link in the header. It replaces `docs/image.png` with the same path and name, so the README link did not change.

### 2026-12-21
- Updated the development dependencies that `npm audit` reported as vulnerable, and accepted what is left in the chain of `exceljs` (`fix/npm-audit-vulnerabilities`, [#42](https://github.com/antonio06/time-tracker/issues/42)). `npm audit` goes from 19 vulnerable packages to `exceljs`, `unzipper` and `uuid`. No code changes.
  - **Decisions** (Antonio): a narrow update instead of `npm audit fix`; accept the rest, explained in [Gotchas](#gotchas); and keep `rolldown` 1.2.19 with its six lockfile entries.
  - **Update.** `vite` 8.3.6 → 8.3.8 (with `rolldown` 1.2.16 → 1.2.19), `eslint` 10.14.0 → 10.17.0, `typescript-eslint` 8.72.1 → 8.75.0, `minimatch` 10.2.6 → 11.0.13 and `cross-spawn` 7.0.6 → 7.1.2. `--before=2026-12-14` leaves out anything published in the last week.
  - **Why not `npm audit fix`.** Its dry run took the newest versions, some published that same day (such as `vite` 8.4.5), moved `rolldown` to 1.5, added `napi-windows-process-start-time` and downgraded `rimraf` 2.7.1 → 2.2.8 inside `exceljs`.
  - **New package.** `@isaacs/nonrecursive-glob-match`, which the fixed `minimatch` depends on (same author). `esrecurse` and `@types/esrecurse` are gone.
  - **Six optional entries in the lockfile.** `rolldown` 1.2.19 declares a WebAssembly binding, `@rolldown/binding-wasm32-wasi`, that neither 1.2.16 nor 1.2.18 declare. It brings `@emnapi/core` and `@emnapi/runtime` (both `2.0.0-beta.2`), `@emnapi/wasi-threads`, `@napi-rs/wasm-runtime` and `@tybys/wasm-util`. All six are dev and optional, have no install scripts, and npm did not install them on this machine (Windows x64). 1.2.18, which `vite` 8.3.8 also accepts, would have left them out.
  - **An advisory changed during the task.** GitHub narrowed the one of `glob` ([GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)) to 14.0.0–14.0.5 on 2026-12-21. The installed 7.2.3 is no longer affected, so `glob` and the packages listed because of it (`archiver`, `archiver-utils`, `zip-stream` and `rimraf`) left the report with no change on our side. The issue still lists them.
  - Checks: `npm run lint`, `npm run test:run` (26 files and 202 tests, as before), `npm run build` and `npm ls` pass.
- The signed-in user can change their password (`feat/change-password`, [#44](https://github.com/antonio06/time-tracker/issues/44)), on a protected page, `/change-password`, reached from a new link in the header.
  - **Decisions** (Antonio): its own page instead of a dialog; at least 8 characters, also in create account; stay on the page after the change, with the form emptied; and no hashing in the mock, left for a real backend.
  - **Mock.** `POST /api/change-password?userId=` checks the current password first, then the length of the new one and that it differs. A rejected request changes nothing, and a wrong current password is a `400`, not a `401`. `POST /api/create-account` rejects a short password too. The mock has its own copy of the minimum, as it is a separate package.
  - **Client.** `pages/change-password/`, with the usual anatomy. Its fields have a `<label>`, unlike the ones of login and create account, and a hidden `username` for password managers. While the change is being sent, the fields are `readOnly`, the button is `aria-disabled`, a second submit is ignored and `LoadStatusLine` says "Changing password…" (its `onRetry` is optional now). The rule of the length is in `common/helpers/password-helpers.ts`.
  - **Header.** The link needs no handler: the route blocker of the time tracker already asks with unsaved changes and refuses while saving. It is a `NavLink`, only for its `aria-current="page"`.
  - **Existing accounts.** The login does not check the length, so `user1` still enters with `test`. The end-to-end tests that create accounts now use `secret123`.
  - **Limits.** Without sessions ([#4](https://github.com/antonio06/time-tracker/issues/4)) the mock trusts the `userId` of the request: the only barrier is the current password, with no limit of attempts. The page does not block leaving while the change is being sent, and the request has no timeout: leaving before the answer means not seeing whether it was changed.
  - **Review.** The `code-reviewer` found no errors. Antonio had its four findings applied: two stale comments, the sentence of `CLAUDE.md` about which pages share `LoadStatusLine`, and the `aria-current` of the header link. There was no second review.
  - **Tests.** 26 files and 202 unit tests (before, 23 and 180). `e2e/change-password.e2e.ts` is new, and there are tests in `access.e2e.ts` and `accessibility.e2e.ts` for the short password and the new page.
  - **End-to-end.** Antonio ran them: 55 of 55 (before, 47). The first run had one failure that did not happen again; which test failed and why are not recorded.
  - **Browser.** Antonio checked it in Chrome.
    - With `user1`, changing `test` to `secret123` shows the success message and empties the form. After logging out, `test` gives "Wrong credentials" and `secret123` gets in.
    - A wrong current password shows "Failed to change password: Current password is wrong", and what was typed stays.
    - Tab goes through the three fields and the button, without stopping on the hidden `username`.
    - The link of the header looks the same on every page.
    - Not tried by hand: the rejections of the form itself, create account with a short password and a second click with a slow mock (the end-to-end tests cover the three). Not checked with a screen reader.
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass.

### 2026-12-18
- Fixed the end-to-end test that failed in the first CI run of the pull request (`chore/e2e-playwright-tests`, [#12](https://github.com/antonio06/time-tracker/issues/12)): 46 of 47, with "Should create an account and enter with an empty month" still on `/create-account`. The rest of the job passed, and the report with the trace was uploaded.
  - **Cause**, rebuilt from the trace: a race in the test, not in the app. After the click on "Create Account" the URL had changed but the login was still on screen, so the username was typed into the field of the login. The create account form then appeared empty, only the passwords were filled, and it showed "Username is required" without sending any request. React Router renders a navigation inside `React.startTransition`.
  - **Fix.** The test waits for the "Create Account" heading before typing. No timeouts or retries changed. The rule is now in [End-to-end tests](#end-to-end-tests) and in `CLAUDE.md`. The other navigations in `e2e/` only assert afterwards or already wait for the new page.
  - **Runs**, each with Antonio's permission. That test with `--repeat-each=20`: 19 of 20. The one that failed was the first of the run and did not reach the changed line: opening the first page took 28 seconds, so the 30 seconds were over before the link could be clicked (the cold start already seen on this machine). The full suite: 47 of 47 in 1.4 minutes. The test also passed here before the fix, so these runs don't prove that the race is gone: that rests on the trace and on the next CI run.
  - Checks: `npm run lint`, `npm run test:run` (23 files and 180 tests) and `npm run build` pass.
  - **Known limit.** On a slow machine, the first end-to-end test of a run can exceed its 30 seconds because of the cold start of the browser and the first page. It has happened on Antonio's machine; in the only CI run so far the first test took 453 ms. No issue and no higher timeout (Antonio): if it ever fails in the CI, it goes to the backlog then.

### 2026-12-17
- End-to-end tests with Playwright (`chore/e2e-playwright-tests`, [#12](https://github.com/antonio06/time-tracker/issues/12)). 47 tests in 5 files drive the built app in Chromium against the mock: access, the time tracker, the yearly summary, the loading and saving states (with `page.route`) and an axe-core check of every page. How to run them and what each file covers is in [End-to-end tests](#end-to-end-tests).
  - **Exception to the rule of not starting servers** (Antonio). `npm run test:e2e` starts two servers (the mock and the built app), so Claude does not run it. For this task only, Antonio allowed it with these conditions: only for #12; always in the foreground; asking him for permission **every time**, with no rule added to `permissions.allow` (`.claude/settings.json` has no changes); no killing or stopping any process (the servers are Playwright's, which closes them when the run ends); and without touching `dev:all` (the tests use ports 3101 and 4173, and Playwright never reuses a server that is running). The rule stays in force for every other task: `CLAUDE.md` says that Claude asks Antonio to run `npm run test:e2e` when the visible behavior of the UI changes. It was run 6 times, each with his permission.
  - **Decisions** (Antonio): include `@axe-core/playwright`, and the exception above. Mine, approved with the plan: Chromium only, one worker with the mock reset before each test, `e2e/*.e2e.ts` so that Vitest does not pick the files up, and the built app instead of the dev server.
  - **Mock.** `getInitialWorkers()` (`mock-data.ts`) gives a deep copy of `user1`. `POST /api/test/reset` puts the data back to it, and only exists with `MOCK_ENABLE_RESET=true` (a normal run answers `404`). `MOCK_PORT` changes the port (3001 by default). `mock-data.spec.ts` (3). The reset route was only exercised through the end-to-end tests.
  - **Setup.** `playwright.config.ts` starts the mock with `npx tsx src/index.ts` and builds and serves the app (`vite build` and `vite preview` into `dist-e2e`) with `VITE_IS_MOCK` and `VITE_BASE_URL` in the environment of the process, which win over `.env`. `locale: 'en-US'`, `forbidOnly` in the CI, the HTML report with `open: 'never'` (by default it opens a server and the command never ends). `tsconfig.e2e.json` is referenced from `tsconfig.json`, so `npm run build` type-checks `e2e/`. ESLint ignores the output folders, and has a block for `e2e/` that turns off `react-hooks/rules-of-hooks`: the `use` of the fixtures of Playwright looks like the hook of React 19.
  - **Expected numbers.** Calculated with a read-only script over `server-mock/src/mock-data.ts` with the rules of the app: November 2026 has Task 1 = 26.20, Task 2 = 115.00 and 141.20 in total; the yearly summary of 2026 is 1859.20 and 7.12, and the one of 2025 is 1936.00 and 7.42 (261 working days in both). Editing Task 1 of the 2nd of November from 0.5 to 2 gives 142.70 and, in the summary, 1860.70 and 7.13.
  - **axe.** The 6 tests pass with no rule left out: the login (also with an error on screen), create account, the time tracker, the yearly summary and the 404 page. That only means that axe finds nothing: it is an automatic check, not a review with a keyboard and a screen reader. The login fields only have a placeholder and no label, and axe accepts that.
  - **CI.** The same job, with the same name (the rule of the branch asks for it by name), runs `npx playwright install --with-deps chromium` and `npm run test:e2e` after the other steps, and uploads the report and the traces if something fails (`actions/upload-artifact@v7`, the latest major according to `gh api`). The timeout goes from 10 to 20 minutes. **The workflow has not run yet**, and its YAML was not validated with a parser (there is none installed, and no Python): the pull request will be the first run. The browser is not cached.
  - **Runs.**
    1. Only `access.e2e.ts`: 10 of 10.
    2. The 5 files: 40 of 47. The first three tests of the run failed with a timeout of 30 seconds: two with "while setting up page" (starting the browser took that long) and one waiting for the **Login** button. A fourth failed because a login did not finish in 5 seconds. The machine had its CPU at 100% and 1.3 GB of memory free, which I saw when I looked, but I did not find out what was using it. The other three were my own mistake: the `<dt>` of the summary has the role `term`, which takes no name from its content, so `getByRole('term', { name })` never matched. They look for the label by its text now.
    3. After Antonio closed tabs and Discord, and with the default timeouts again (I had raised them to 60 and 10 seconds in between, and he asked to put them back): 47 of 47 in 1.5 minutes.
    4. With three temporary mutations, see below.
    5. On the state before the review: 47 of 47 in 2.6 minutes.
    6. After the review, with `MOCK_FAIL_RATE=1`, `MOCK_MAX_DELAY_MS=3000` and `MOCK_SAVE_DELAY_MS=8000` set in the environment of the command, to check that `playwright.config.ts` turns them off for the mock: **46 of 47** in 3.0 minutes. If the variables had reached the mock, every load would have failed; 46 tests pass and the mock printed no "Simulating" line, so they did not. The one that failed is the first test of the run (log in with valid credentials): it timed out at 30 seconds waiting for the login page to show its fields, which is the cold start of the browser and the first page, the same kind of failure as in run 2 (right after it the machine had 2.2 GB free and the CPU at 73%). I did not rerun it and left the timeouts as they are, as Antonio asked: whether to raise them is decided later. The CI runner is probably faster, but that is a guess.
  - **Do the tests fail?** Three mutations in `time-tracker.page.tsx`, reverted afterwards (`git diff -- src` is empty): without the `isLatestRequest()` check in the `then` of `loadedTrackerList`, the test of the response that arrives late fails; without it in the `catch`, the one of an old failure fails (an alert shows); without the `if (!isEditable)` of `saveDashboard`, the ones of "nothing while loading", "a month that failed to load" (a `PUT` is sent over an empty table) and "while saving" fail (a second **Save** sends a second `PUT`). The only test of the file that still passed was the one of the selectors after a failed month, which has no relation with those lines. The test of the rejected save also failed, but in its `beforeEach` (the first load of November did not finish in 5 seconds, neither the month nor the years), which no mutated line explains; I did not find the cause and it did not repeat in the final run.
  - **Playwright and `aria-disabled`.** Playwright treats `aria-disabled="true"` as disabled and waits for the button, so the tests that click an unavailable control, as a user can, use `{ force: true }`.
  - **Limit of the "no `PUT`" tests.** The ones that check that nothing was saved (`expect(saves).toEqual([])`) read the list right after the click, without waiting for the `request` event of the browser. A `PUT` that left a moment later would not be seen by that line. With the guard of `saveDashboard` removed they did fail (see above), so they detect it in practice, but the check is not airtight.
  - **Review.** The `code-reviewer` found no errors. Antonio decided on its three findings: (1) the two places where the tests use CSS instead of a role are documented as the only exceptions, in this README and in `CLAUDE.md`, and the tests did not change: the `<dl>` cards of the summary (the role `term` takes no name from its content) and the list of `<option>` of the year selector, which is read all at once (a role does give each option a name, so that one is a convenience and not a limit); (2) the mock of the tests gets `MOCK_MAX_DELAY_MS`, `MOCK_FAIL_RATE` and `MOCK_SAVE_DELAY_MS` set to `0` in `playwright.config.ts`, because Playwright starts it with the environment of the terminal and a variable left there would reach it; (3) the README of `MOCK_PORT` now says that the default only applies if it is missing or not a number: `-5` or `70000` are not corrected and the server fails to start.
  - **Not covered**, as the README says: Firefox and WebKit, the 15 second timeout of the save and the `beforeunload` warning. The `aria-disabled` behavior is read from the documentation of Playwright, not tried without `force`.
  - **Found on the way, not fixed.** `npm install` reports 19 vulnerabilities (2 high and 2 critical), none in the new packages: `npm audit` lists `exceljs`, `archiver`, `unzipper`, `glob`, `uuid`, `eslint` and its typescript-eslint packages, `cross-spawn`, `minimatch`, `rimraf` and `vite`. They are already there before this task, and I did not look at which ones matter during this task; that analysis (which ones reach the app and which are development only) is in [#42](https://github.com/antonio06/time-tracker/issues/42).
  - Checks: `npm run lint`, `npm run test:run` (23 files and 180 tests, before 22 and 177), `npm run build` and `npm run typecheck:api-server` pass. `npm run test:e2e` gave 47 of 47 in runs 3 and 5, and 46 of 47 in the last one (see "Runs"), so it is not yet reliable on this machine at the first test of a run.

### 2026-12-16
- The browser's Back and Forward buttons no longer leave the time tracker while saving (`fix/back-button-while-saving`, [#38](https://github.com/antonio06/time-tracker/issues/38)). With unsaved changes they ask for confirmation too.
  - **Decision** (Antonio): move to a data router and block with `useBlocker`, for both cases. Ruled out: limiting it to the save, keeping the pending save outside the page (already ruled out in #6) and accepting the limit.
  - **Router.** `RouterComponent` uses `createBrowserRouter` and `RouterProvider` instead of `BrowserRouter`. The routes and the scenes don't change. The router is created on the first render, not on import, as it needs `window` and the specs load that module through the `@/core/router` barrel.
  - **One guard.** A single `useBlocker` in the page covers Back, Forward and the yearly summary link, whose click handler is gone. While saving it stays on the page and shows the warning; with unsaved changes it asks with `window.confirm`. `isLeaveBlocked` (`time-tracker.business.ts`) is the rule. Closing the tab is still handled by `beforeunload`.
  - **Logout.** It clears the user before navigating, so the header still decides on its own. It discards the changes and navigates in the same event, before any render, so `UnsavedChangesContext` also keeps the flag in a ref (`hasUnsavedChanges`). Without it the blocker would refuse that navigation. There would be no second dialog, as the page unmounts before it can ask, but the login would only be reached through the redirect of `ProtectedRoute`, which relies on the order in which React renders (deduced from the code, not run).
  - **Ctrl+click** on "Yearly summary" no longer asks: it opens a new tab and leaves this one as it was.
  - **Tests.** `isLeaveBlocked` (3) and `unsaved-changes-provider.spec.ts` (3): 22 files and 177 tests (before, 21 and 171). The blocker needs a DOM and is not covered.
  - **Browser.** Antonio checked it in Chrome, with `MOCK_SAVE_DELAY_MS=8000`.
    - Back during the save stays on `/time-tracker` with "Saving in progress…", and when the save ends "Dashboard saved successfully" shows.
    - With unsaved changes, Back, Forward, the "Yearly summary" link and logout ask for confirmation only once: **Cancel** stays on the page with the change and **OK** navigates (Back goes to the login if it was the previous page).
    - With no changes, nothing asks.
    - Ctrl+W with changes warns, and **Cancel** keeps the page.
    - Router: the login with `user1` and creating an account (`user2`) work, and F5 on `/time-tracker` goes back to the login.
    - Back and Forward: while the dialog is open the address bar shows the destination. After **Cancel** it goes back to `/time-tracker` with the change, and the next attempt asks again.
    - Not checked: Firefox and Narrator.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.

### 2026-12-15
- A pending save can no longer be overtaken or hang (`fix/pending-save`, [#6](https://github.com/antonio06/time-tracker/issues/6)). Leaving the page while saving and coming back before the `PUT` ended loaded the old month as `ready`, and saving it again undid the first save; and a `PUT` that never answered left the page in "Saving…".
  - **Decisions** (Antonio): block leaving while saving, instead of keeping the pending save outside the page, which would also cover the Back button but would lose the error of a save that fails while the user is away. After a timeout, keep the changes and let the user save again, instead of reloading the month, which would delete unsaved edits if the server had not saved.
  - **Step 1, to reproduce it.** `MOCK_SAVE_DELAY_MS` (`server-mock/src/simulation.ts`): `PUT /api/dashboard` waits exactly that long, and only it. `MOCK_MAX_DELAY_MS` is random on every request, so a slow `PUT` with a fast `GET` could not be reproduced. Antonio reproduced it with 8 seconds before the fix: **Save**, "Yearly summary" and back in under 8 s showed the old value (`0,5` instead of `5`) as editable, and a reload afterwards showed the saved `5`. The wiring was checked with a throwaway script that called a replica of the registration order in memory, so no port was opened: with 400 ms a `GET` during the `PUT` returned the old month, and with no variable, `abc` or `-5` there is no delay.
  - **Leaving.** `UnsavedChangesContext` has `isSaving` and `setIsSaving`, and the page sets it from `status === 'saving'` in an effect, so `status` stays the single source of truth. While it is true: the link to the yearly summary calls `preventDefault` and shows `getLeaveWarning`, the logout of `Header` does nothing and the button is `aria-disabled` with the name "Log out (not available while saving)" (the reason is also in the live status line), and `UnsavedChangesProvider` asks before closing the tab also when there were no unsaved changes (`isDirty || isSaving`).
  - **Timeout.** `saveDashboardMock` passes `AbortSignal.timeout(15_000)`. `isTimeoutError` (`common/helpers/request-helpers.ts`) tells the `TimeoutError` apart, and `getSaveErrorMessage` gives it its own alert: the changes may or may not have been saved, press **Save** again. The `catch` already left the month `ready` and `isDirty` untouched, so nothing typed is lost. It also bounds the block above, which could otherwise last as long as the server takes.
  - **Limits.** The Back button still leaves during a save (`BrowserRouter` has no `useBlocker`, already the case for unsaved changes). A save that timed out still reaches the server, so it could land after a newer one; closing that needs a version of the month on the server. `api-real.ts` is still "Not implemented" and has to apply the same timeout. The logout button is not linked to the status line with `aria-describedby`, as the header does not know its id: its name carries the reason. The first two are in "Saving model" and in the Backlog ([#38](https://github.com/antonio06/time-tracker/issues/38) and [#39](https://github.com/antonio06/time-tracker/issues/39)).
  - **Tests.** `getLeaveWarning` (2) and `getSaveErrorMessage` (2) in `time-tracker.business.spec.ts`, `isTimeoutError` (3, with a real `AbortSignal.timeout`) and 2 in `header.component.spec.ts` (rendered with a provider with `isSaving: true`): 21 files and 171 tests (before, 21 and 162). The click handlers, the `beforeunload` effect and the effect that syncs `isSaving` need a DOM and are not covered.
  - **Browser.** Antonio checked it in Chrome.
    - With `MOCK_SAVE_DELAY_MS=8000`: pressing **Save** twice quickly sends a single `PUT`. While saving, "Yearly summary" does not navigate and shows "Saving in progress…", logout is dimmed and does nothing, and Ctrl+W asks for confirmation. When the save ends, "Dashboard saved successfully" shows and the link and logout work again. Also with no changes: **Save** without editing anything and Ctrl+W during "Saving…" asks for confirmation too (Antonio cancelled it).
    - With `MOCK_SAVE_DELAY_MS=20000`: after 15 s the `PUT` shows as canceled and the "may or may not have been saved" alert appears. The table stays editable with the change, **Save** is available and changing month warns about unsaved changes. Without saving again, reloading after 20 s showed the change: the server saved after the abort, as "Saving model" and [#39](https://github.com/antonio06/time-tracker/issues/39) assume.
    - With no variables: **Save**, editing, changing month, the Excel export and logout work as before.
    - Not tried: Narrator with the logout as "not available while saving".
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass.

### 2026-12-14
- The years of the year selector come from the server (`feat/years-from-server`, [#7](https://github.com/antonio06/time-tracker/issues/7)). They were generated on the client from a hardcoded first year, 2025.
  - **Decisions** (Antonio): every year up to the current one, without gaps, from the first one with tasks and at the previous one at the latest, so a new account can fill in the previous year. While they load, or if that fails, the selector only has the year on screen.
  - **Server.** `GET /api/years?userId=` returns a `number[]` built by `getUserYears` (`server-mock/src/years.ts`) with the year of the server's clock. In mock mode the app's default year is fixed to 2026, so from 2027 on the list also has later years.
  - **Client.** `getYears` in the page's `api/` (the real one is not implemented), `mapYearsToVm`, and `getSelectableYears`, which adds the year on screen to the ones of the server so the select always has the option of its value. The page asks for them when it mounts, with its own latest-request tracker, apart from the month: without them the month can still be edited. `years.ts` of the selector and `getYearRange` are gone.
  - **Limits.** **Retry** reloads the month, not the years, and they are not asked for again after **Save**: they are when the page mounts again. There is a single alert, so a change of month, **Save** or **Retry** close the error of the years although they are still missing, and if the month and the years both fail, only the last message stays. After the review, Antonio accepted the closing of the error of the years: the comments of the page, "Features" and "Saving model" now record the exception.
  - **Tests.** `server-mock/src/years.spec.ts` (3), 3 in `time-tracker.business.spec.ts` and 2 in `time-tracker.mapper.spec.ts`; the 3 of `getYearRange` are gone: 21 files and 162 tests (before, 20 and 157). The route was checked with a temporary spec, since deleted, that replaced `serve`, so no port was opened. The page has no component test.
  - **Browser.** Antonio checked it in Chrome.
    - `user1`: `GET /api/years?userId=1` returns `[2025,2026]`, the selector shows both years and each one loads its tasks.
    - A new account gets `[2025,2026]` too, with an empty table.
    - With `MOCK_MAX_DELAY_MS=3000`, while loading the selector only has 2026 and the status line says "Loading November 2026…"; then it has 2025 and 2026.
    - With `/api/years` blocked in DevTools, coming back from the yearly summary: "Error loading years: TypeError: Failed to fetch" shows in the alert strip, and the month loads and can be edited.
  - Checks: `npm run lint`, `npm run test:run`, `npm run build` and `npm run typecheck:api-server` pass.
- Alerts can no longer be off screen (`fix/alert-position`, [#34](https://github.com/antonio06/time-tracker/issues/34)). They were at the end of each page, inside the part that scrolls, and their close button was the last thing in the Tab order.
  - **Decision** (Antonio): a strip of their own between the header and `main`. A sticky box above the table and a floating one at the bottom were ruled out, as both cover content, which can hide the focused field (WCAG 2.4.11).
  - **The change.** `AppLayout` wraps `main` in the new `AlertSlotProvider` (`common/components/alert`), which renders an empty element before it, and `Alert` renders into that element with a portal. Without the provider, as in its spec, it renders where it is. The move happens when the page mounts, so both live regions are in place before any message. The pages did not change.
  - **Tab order.** The close button now comes before the content, so after closing a message with the keyboard the next Tab goes into the page instead of leaving it.
  - **Margin.** The box has 8px above and below (before, 16px above), so it does not touch the content.
  - **Limits.** The content moves down about 50px while a message is shown, and back up when it closes: e.g. the success message closes with the first edit after saving. From **Save**, the close button is reached with Shift+Tab. In a very short window, the alert takes height from the content until it is closed.
  - **Tests.** `app-layout.spec.ts` (1): 20 files and 157 tests (before, 19 and 156). The portal needs a DOM, so it is not covered.
  - **Browser.** Antonio checked it in Chrome.
    - Narrator reads the errors of an empty login, "Username is required, Password is required", also the second time **Login** is pressed.
    - With many tasks and scrolled to the bottom, the success message of **Save** shows below the header.
    - From **Save**, Shift+Tab to the "×", Enter and Tab: the focus goes to "Yearly summary".
    - Editing an hour after saving closes the success message, and the jump of the table is not a bother.
    - With `MOCK_FAIL_RATE=1`, the load error shows at the top; after restarting the API without it, **Retry** loads the data and closes the alert.
    - At 320px wide, the errors of an empty login show at the top, inside their box.
    - With the API stopped, the error of the yearly summary shows in the strip.
    - On the login, the case of the issue: Shift+Tab from Username to the "×", Enter and Tab, and the focus goes back to Username instead of leaving the page.
    - Not tried: the three errors of create account at 320px.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- Alerts stay until they are closed (`fix/alert-timing`, [#9](https://github.com/antonio06/time-tracker/issues/9)). They hid after 3 seconds with no way to pause or close them (WCAG 2.2.1).
  - **Decision** (Antonio): no timer at all. Pausing on hover and focus, or giving longer messages more time, would still leave a time limit.
  - **Close button.** A "×" named "Close message", 24×24, outside the two live regions so it is not announced with the message. The regions are still always mounted and have no styles: the colored box is now the element that wraps them. On click, the focus moves to that box before the button disappears.
  - **Stale messages.** As nothing hides on its own, the pages close what is no longer true. In the time tracker, **Save** closes the previous alert when it starts, and a local change (`markAsDirty`) closes the success message, not errors or warnings. The Excel export closes nothing: the review found that it also closed a failed save's error while the changes were still unsaved. Login and create account close the previous error when they send the request. The month and year changes and **Retry** already hid it.
  - **Narrow windows.** The review found that the text got out of the colored box, as the 30% of the width now included its padding. The box is at least 18rem wide, without going past the window, and long words wrap.
  - **Limits.** The alert is under the table, as before, so with many tasks it can be off the screen ([#34](https://github.com/antonio06/time-tracker/issues/34)). The error of a failed export stays after a later export works, until it is closed. In development, the yearly summary can keep the error of one of the two first loads that StrictMode sends over the figures of the other. `useHideMessage` and `hideAlert` keep their names, although nothing hides on a timer now.
  - **Tests.** `alert.component.spec.ts` has 2 new tests: 19 files and 156 tests (before, 154). The click, the focus and the hook are not covered: they need a DOM.
  - **Browser.** Antonio checked it in Chrome.
    - The error of an empty login was still there after more than a minute. The "×" closes it with the mouse and with Tab + Enter, with the focus outline visible.
    - The success message of **Save** stays, and any local change closes it: editing an hour, renaming a task, adding one or deleting one. A change of month with unsaved changes shows its warning, which stays until **Save** replaces it.
    - With `MOCK_FAIL_RATE=1`, the load error stays; after restarting only the API without it, **Retry** loads the data and closes the alert.
    - With the API stopped, **Save** fails, and **Generate excel** downloads the file without closing that error.
    - At 320px wide, the login error stays inside its box.
    - Not tried: the multi-line errors of create account at 320px, and Narrator.
  - **Tab after closing.** Closing with the keyboard, the next Tab leaves the page for Chrome's tab search button. The focus is not lost, but the alert is the last thing on the page, so there is nothing after it. Added to [#34](https://github.com/antonio06/time-tracker/issues/34).
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.

### 2026-12-11
- Chrome no longer shows an invalid value tooltip on hours that are not multiples of 0.25 (`fix/hour-input-tooltip`, [#30](https://github.com/antonio06/time-tracker/issues/30)).
  - **The change.** The hour input of `row-table.component.tsx` has `title=""`, as Chromium only shows its validation message on hover when there is no `title` attribute (checked in its source), and `aria-invalid={false}`, so that screen readers don't announce the cell as invalid. Antonio chose it over `step="any"` with a key handler for the arrows.
  - **Limit.** For the browser the value is still invalid (`:invalid` matches), which nothing in the app uses.
  - **Browser.** Antonio checked it in Chrome: there is no tooltip over the `1,2` of day 25, where ↓ gives `1` and ↑ gives `1,25`, and none over a `7,2` typed on day 23. Not checked with a screen reader (Narrator) or in other browsers.
  - No new tests, as it is two attributes.
  - Checks: `npm run lint`, `npm run test:run` (19 files and 154 tests, as before) and `npm run build` pass.
- Element selectors in CSS Modules no longer style the whole app (`refactor/scope-css-module-selectors`, [#21](https://github.com/antonio06/time-tracker/issues/21)). CSS Modules only scope class names, so the `input`, `img`, `tr` and `form` rules of three modules applied everywhere.
  - **Global.** The base look of the inputs (no border, padding, full width, centered text) moved to `index.css`, as the table, the login and create account use it.
  - **Scoped.** `input:disabled` and the spin buttons to the table cells, `tr` to `.table`, `img` to `.deleteButton`, and each `form` to a `.form` class of its module. The header icons now set their own 16px, which they got from the table.
  - **Rule.** `CLAUDE.md` now says that every selector of a `*.module.css` starts with one of its classes.
  - No new tests, as it is CSS and one `className`. In the built CSS, the only element rules without a class are the ones of `index.css`.
  - **Browser.** Antonio checked it in Chrome, comparing screenshots from before and after: the login, create account, the time tracker (header, trash icons, the lines under the rows, including the table header and the total row, weekends and totals) and the yearly summary look the same. Tab shows the focus outline on the login fields, and the hour cells show no arrows.
  - Checks: `npm run lint`, `npm run test:run` (19 files and 154 tests, as before) and `npm run build` pass.
- The arrows of the hour inputs move by a quarter of an hour (`fix/hour-input-step`, [#25](https://github.com/antonio06/time-tracker/issues/25)). With no `step` the browser used 1, so ↑ on `7,5` went to `8` and ↓ to `7`.
  - **The change.** `step={0.25}` on the input of `row-table.component.tsx`. Antonio chose it over `0.5`, `0.01` and adding 0.25 to the exact value with a key handler.
  - **Limit.** A value that is not a multiple of 0.25, like `7,3`, can still be typed and saved. The arrows snap it to the next multiple (↑ `7,5`, ↓ `7,25`). The browser treats it as invalid, and Chrome says so in a tooltip when the mouse is over the cell: with `1,2` it asks for a valid value and suggests `1` and `1,25`. It already happened before with any decimal (step 1); now only with values that are not multiples of 0.25. Recorded, not fixed ([#30](https://github.com/antonio06/time-tracker/issues/30)).
  - **Browser.** Antonio checked it in Chrome: ↑ on `7,5` gives `7,75`, and then ↓ twice gives `7,25`; from `1,2`, ↓ gives `1` and ↑ gives `1,25`; ↓ on `0` stays at `0`; `1,005` and Tab gives `1,01`. The totals update, and an arrow marks the month as unsaved, so changing it shows the warning. The tooltip above was seen there too.
  - No new tests, as it is one attribute.
  - Checks: `npm run lint`, `npm run test:run` (19 files and 154 tests, as before) and `npm run build` pass.

### 2026-12-10
- Upgraded Hono in `server-mock` to fix its known vulnerabilities (`fix/hono-vulnerabilities`, [#27](https://github.com/antonio06/time-tracker/issues/27)): `hono` 4.12.24 → 4.13.24 and `@hono/node-server` 2.0.4 → 2.1.11. `npm audit` goes from 2 vulnerable packages to none. No code changes, and Hono stays on major 4.
  - **The one that mattered.** The ReDoS in the CORS middleware ([GHSA-8j4g-w8fx-2239](https://github.com/advisories/GHSA-8j4g-w8fx-2239)): a preflight with 16,000 spaces in `Access-Control-Request-Headers` took 301 ms before and 0.5 ms after.
  - **Behavior.** A throwaway script ran `index.ts` in memory with both versions, replacing `serve` so no port was opened. The only difference in the responses is that the preflight now lists `QUERY` in `Access-Control-Allow-Methods`. That script does not exercise `@hono/node-server`.
  - **Browser.** Antonio checked it with the mock restarted on the branch (`hono` 4.13.24): the login works, with a `204` preflight; the timesheet loads (`GET` `200`); **Save** gets its preflight and a `200` from the `PUT`; and the yearly summary shows the saved change (`1859,70` and `7,13`).
  - Checks: `npm run typecheck:api-server`, `npm run lint`, `npm run test:run` (19 files and 154 tests, as before) and `npm run build` pass.
- `server-mock` is now type-checked (`chore/typecheck-server-mock`, [#11](https://github.com/antonio06/time-tracker/issues/11)). Before, `tsc -b` only reached the files that its specs import, and `tsx` runs it without checking types.
  - **The change.** `server-mock/tsconfig.json` (strict), a `typecheck` script there and `typecheck:api-server` in the root. CI also installs the dependencies of `server-mock`, caches both lockfiles and runs the script after the build, in the same job, so the required check keeps its name. `typescript` 6.0.3 and `@types/node` 24.19.2, the versions of the root, are new dev dependencies of `server-mock` (approved by Antonio). The verify step of the `new-page` skill runs the script too.
  - **Config.** `moduleResolution: bundler`, because the mock has extensionless imports, which `tsx` accepts. `skipLibCheck` is needed: without it the WebSocket types of Hono fail, as they expect the ones of the DOM. The specs are excluded: they use the globals of Vitest, which `server-mock` does not have, and `tsconfig.test.json` already checks them.
  - There were no type errors to fix. The `/// <reference types="node" />` of `simulation.ts` is gone, as the tsconfig covers it.
  - Checks: `npm run typecheck:api-server` passes, covers the 7 files of `server-mock/src` that are not specs and fails with a type error planted in `index.ts` (removed afterwards). It also passes in a clean copy of `server-mock`, without the root dependencies. `npm run lint`, `npm run test:run` (19 files and 154 tests, as before) and `npm run build` pass. The workflow has not run yet: it will on the pull request.

### 2026-12-09
- The hour inputs no longer keep negative numbers or more than two decimals (`fix/hour-input-validation`, [#14](https://github.com/antonio06/time-tracker/issues/14)). Before, `7.5 + 1.005 = 8.504999…` showed `8.50` in the day total, and the arrow ↓ went below 0.
  - **Decisions** (Antonio): block negative numbers, two decimals (not quarter hours), and leave the mock server alone: it still accepts any hours in the `PUT`.
  - **Rounding.** `roundHours` (`common/helpers/common-helpers.ts`) uses the rule of `formatHours` (the decimal value, half away from zero): it formats with `createHoursFormatter('en-US')` and reads the text back with `Number`. The locale is fixed so the text always has a "." and no thousands separator, whatever the machine: with grouping, `1234.5` would be `'1,234.50'` and `Number` would give `NaN` (checked in Node). `toFixed` and the `Number(x + 'e2')` trick are not used, for the reasons of 2026-12-01. `-0.001` gives `0` (not `-0`) and `NaN` gives `0`.
  - **When.** The cell (`row-table.component.tsx`) rounds when it loses focus and when Enter is pressed, not on every key press, or `1.005` could not be typed. It reads the state, not the input, and only changes it if the rounding changes something, so leaving a cell that was not edited does not mark the month as unsaved. As every value is rounded when its cell is left, the `PUT` and the Excel get two decimals too, and sums of two decimal values never land on a half cent: `7.5 + 1.01` shows `8.51` (checked in Node that `7.5 + 1.005` shows `8.50` without the rounding).
  - **Negative numbers.** The inputs have `min="0"` and `isValidHours` (`time-tracker.business.ts`) rejects a negative value, `NaN` and `Infinity`. The page handler ignores an invalid value instead of changing it to 0: React puts the previous value back, so a "-" typed in front of a 5 does not lose the 5, and nothing is marked as unsaved. `updateTaskHoursByDay` still stores exactly what was typed.
  - **Tests.** `roundHours` (10) and `isValidHours` (3): 19 files and 154 tests (before, 141). The test "Should create its formatter only once…" had to change: the module now builds two formatters (the one of the app and the en-US one of `roundHours`), so it counts the calls after the import, checks that formatting adds none and that exactly one has no locale. The cell and the page have no component test, so blur, Enter and `min` are not covered.
  - **Not done.** There is no maximum per day, and the inputs have no `step`, so the arrow ↑ on `7,5` still goes to `8` and ↓ to `7` (seen in Chrome, recorded in [#25](https://github.com/antonio06/time-tracker/issues/25)). A cell that comes from the API with more than two decimals is rounded, and marks the month as unsaved, the first time it is left; the mock data has none.
  - **Browser.** Antonio checked it in Chrome and it all works: `1,005` becomes `1,01` with Tab and `2,675` becomes `2,68` with Enter; a day with `7,5` and `1,005` totals `8,51`; the arrow ↓ stays at 0 and a "-" typed in front of `5,5` is ignored; leaving cells without changing them and then changing the month shows no warning; clicking **Save** straight after typing `1,005` sends `1.01` in the `PUT`, and with **Generate excel** the cell comes out as `1,01`.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- `code-reviewer` is told to follow what each new control and option does (`chore/code-reviewer-trace-controls`, [#16](https://github.com/antonio06/time-tracker/issues/16); no app code changes).
  - **The change.** Check e ("Behavior errors") of `.claude/agents/code-reviewer.md` has a new point: for every control or option that the changes add or modify, including the empty or default ones, follow the code from its handler to where it ends, through every guard and helper, note which values the handler ignores or rejects, and decide it from the code, not from what the README says.
  - **Baseline.** Before editing the agent, two runs with the previous prompt, asked only to "review the branch", on temporary changes with planted problems (never committed, deleted afterwards):
    1. A `<select>` whose empty default option `Sort by` is ignored by its handler, and a `Weekends only` button whose handler rejects its value.
    2. A `<select>` whose option `Without hours` has `value="empty"`, while the helper, in another new file, only has the key `no-hours`, so the handler returns without changing anything.
  - **Result.** Both runs saw the uncommitted changes and reported every planted problem: `Weekends only` and `Without hours` as `error`, `Sort by` as `aviso`. The second run followed the option to the keys of the helper. They also reported real problems of the planted code (rows hidden while editing, no spec, no Work log entry).
  - **Not demonstrated.** The previous prompt already found both cases, so the new point is a reinforcement with no proven improvement. It has only been loaded, not exercised: the final review (below) ran with it after reloading the window, but the branch adds no controls or options to trace. The first case was not blind, as the README describes its shape (the Backlog line of #16 and the entry of 2026-12-04) and the agent said so about `Sort by`. The second is not described there, although it has the same general shape. The only miss of the previous prompt is still the one on `4af3b56`.
  - **Backlog.** #16 is closed and its line is removed, because the instruction it asked for is added, although the improvement is not demonstrated.
  - **Cost.** Each baseline run used about 67,000 tokens and took between 1.5 and 2 minutes.
  - **Final review.** The first one, launched before reloading the window, got no diff: the hook of the agent blocked its four `git` calls (`timed out; blocking because onFailure is "block"`), so it only read the final files and had to be repeated. The cause of the timeout was not found. After reloading the window, the repeat ran `git` normally and reported no findings, using about 58,000 tokens in 1 minute.
  - Checks: `npm run lint`, `npm run test:run` (19 files and 141 tests, as before) and `npm run build` pass.

### 2026-12-08
- The yearly summary no longer shows zeros that are not data (`feat/yearly-summary-loading`, [#13](https://github.com/antonio06/time-tracker/issues/13)). It started with a summary of zeros, so it showed `0.00` while loading, and kept showing it if the load failed, once the alert was gone.
  - **The change.** The page has a `LoadStatus` (`loading`, `ready`, `error`) and no summary until the year is loaded. Both cards show a dash instead, with `aria-hidden` as the status line already says what is going on, and the list is `aria-busy` while loading. A year with no hours still shows `0.00`.
  - **Wider than the issue**, decided by Antonio: a failed load keeps the dashes, with a fixed message and a **Retry** button.
  - **Shared status line.** `MonthStatus` moved from the time tracker to `common/components/load-status` as `LoadStatusLine`, since pages can't import from each other. Its `id` is now optional, and it has a new `align="start"` option that the time tracker does not use. `SheetStatus` is now `LoadStatus | 'saving'`.
  - **No latest-request tracker**: the year can't change while the page is mounted, and **Retry** only exists after a failure. In development, StrictMode sends the first load twice: if only one of them failed, the status would be that of the one that arrives last.
  - **Tests.** `summary-list.component.spec.ts` (4) and `getSummaryStatusMessage` (1): 19 files and 141 tests (before, 18 and 136). The page has no component test.
  - **Browser.** Antonio checked it: with a slow API, 2026 and 2025 load as expected; a failed load works with **Retry**, and Tab moves on correctly from there; the status line of the time tracker is still centered. Not checked with a screen reader.
- The inputs show where the keyboard focus is (`fix/input-focus-visible`, [#19](https://github.com/antonio06/time-tracker/issues/19)). `input:focus { outline: none; }` in `row-table.module.css` removed the outline of every input of the app, as CSS Modules only scope class names.
  - **The change.** That rule is gone, and `index.css` has an `input:focus-visible` outline of 2px in `--color-accent` (8.43:1 on white, WCAG asks for 3:1), with a 2px offset. Antonio chose it over the browser's default outline, so it does not depend on the browser.
  - **Mouse.** A click on an input shows the outline too: browsers match `:focus-visible` on any focused text field.
  - **Table cells.** In the browser, on December 3 the right side of the outline was hidden under the cell of day 4, and the box was not centered. The inputs are `width: 100%` plus 10px of side padding, so they stuck out 10px. Inside the table they now have no side padding (`.cell input` in `row-table.module.css`), and neither does `.dayTotal`, which copies their box. Numbers, totals and task names move 10px to the left. Login and create account are not affected. `box-sizing: border-box` was ruled out, as it would take 20px off the writing area.
  - **Backlog.** The other element selectors of the CSS Modules are still global, recorded and not fixed ([#21](https://github.com/antonio06/time-tracker/issues/21)).
  - No new tests, as it is CSS only. In the built CSS the old rule is gone and the new ones are there.
  - **Browser.** Antonio checked it. In the table the outline is complete and centered (October 5 and 30), and the numbers and totals are centered under their day (before, about 10px to the right). The Task column did not get narrower and the task name reads well. Login and create account look the same, and Tab shows their outline.

### 2026-12-07
- The logout can be used with the keyboard (`fix/logout-keyboard`, [#10](https://github.com/antonio06/time-tracker/issues/10)). It was an `<img onClick>`: no focus, no button role and nothing on Enter or Space.
  - **The change** (`header.component.tsx`). The icon is now inside a `<button type="button">` named "Log out", with `alt=""` as it is decorative. A native button needs no `tabIndex`, `role` or key handlers. `logout` did not change.
  - **Look** (`header.module.css`). The button has no padding, border or background. Keyboard focus shows an outline in `--color-text-on-color` (5.54:1 on the header), on the button and not on the image, whose `filter` would invert it.
  - **Tests.** `header.component.spec.ts` (2): 18 files and 136 tests (before, 17 and 134). Enter, Space and the focus style are not covered: they need a browser.
  - **Backlog.** Found on the way, recorded and not fixed: the inputs have no visible focus ([#19](https://github.com/antonio06/time-tracker/issues/19)).
  - **Browser.** Antonio checked it: the header looks the same, Tab shows the outline, Enter and Space log out, with unsaved changes the confirmation shows and **Cancel** stays on the page, a mouse click leaves no outline, and it works the same on the yearly summary. Not checked with a screen reader.
- The alerts of the previous month no longer stay over the new one (`fix/hide-load-error-on-period-change`, [#5](https://github.com/antonio06/time-tracker/issues/5)). Alerts last 3 seconds, so one could still be on screen after switching.
  - **The change** (`time-tracker.page.tsx`). `clearAlert` calls `hideAlert` with `isVisible` set to `false`, so `useHideMessage` did not change. It runs when the month or the year does change, and on **Retry**.
  - **Wider than the issue**, decided by Antonio: a change of month or year hides any alert, not only the load error, as all of them are about the month being left. A blocked change still shows its warning.
  - **Retry** hides it too: otherwise the old error would stay on screen while the same month loads again, or over its tasks once they arrive.
  - **Limit.** Only the alert already on screen is hidden. An Excel export that fails after the change would still show its error.
  - No new tests: the change is in the page, which has no component test.
  - **Browser.** Antonio checked it. With `MOCK_MAX_DELAY_MS=5000` and `MOCK_FAIL_RATE=1`, changing the month or the year hides the load error at once, and **Retry** hides it until the load fails again. With no variables, changing the month hides "Dashboard saved successfully", and with unsaved changes the month stays and its warning shows for its 3 seconds.
  - **Review.** `code-reviewer` used paths relative to the repository root in its findings, so the line of its instructions that was still untested (2026-12-04) is now checked.

### 2026-12-04
- Added the `code-reviewer` subagent (`.claude/agents/code-reviewer.md`, `chore/code-reviewer-agent`; no app code changes). With its own clean context, it reviews the changes of a task against `main`, including uncommitted and new files, and returns findings by severity (`error` / `aviso` / `sugerencia`) without fixing anything. It checks the `CLAUDE.md` rules, the documentation, the line endings and final newline of new files, comments that don't match the code, and behavior errors that can be described with a concrete action and its wrong result. `CLAUDE.md` ("Ramas") now says to launch it at the end of every task that changes files, except one that only changes `.md` files outside `.claude/` (the README, `docs/`...). Changes to the `.md` files of `.claude/`, such as agents and skills, do launch it. It also says to show its findings without applying them.
  - **New convention** in `CLAUDE.md`: new files use LF and end with a newline, and existing CRLF files are not converted. There was no such rule, and the repository has both kinds of files.
  - **Tool limits.** The agent's `tools` field (`Read, Grep, Glob, Bash`) removes Edit, Write and the rest, but it can't limit Bash to some commands, and the rules of `.claude/settings.json` apply to the whole session. So a `PreToolUse` hook declared in the agent's frontmatter (`.claude/hooks/code-reviewer-bash-guard.mjs`) only lets through `git diff`, `status`, `log` and `show`: no quotes, pipes, redirections or chained commands, options only from a list (so no `--output` or `--no-index`) and no paths outside the repository. It is meant to fail closed. The script blocks a call whose input it can't read (checked), and `onFailure: block` (Claude Code 2.1.295 or later) covers a script that does not start or times out: `onFailure: block` has **not been tested at runtime**, that behavior comes from the documentation.
  - **Limits.** It checks the text of the command, so it is a guardrail, not a sandbox. Claude Code only runs it if the workspace trust dialog of the folder was accepted. Git can still run the `textconv` and external diff filters of your configuration, and `git status` may refresh the index.
  - The guard was checked without the agent with 14 commands it must allow and 29 inputs it must block.
  - **Loading.** The session that created the `.claude/agents/` folder did not find the new agent: the window had to be reloaded. A line added to the agent file after that did not reach the next run either, so reload after changing it. That line, which asks for paths relative to the repository root in the findings, is **still untested**: it will be checked in the review of the next task. The run that did not get it said that its environment asks for absolute paths, so it may not be followed.
  - **Test on `4af3b56`**, the first version of the year selector. The agent only had `Read`, `Grep`, `Glob` and `Bash`, and the hook applies to it: `git status` ran and `git rev-parse HEAD` was blocked. It reported the CRLF and missing final newline of the two new files, `styles` instead of `classes`, the hardcoded years, the leftover comment and the outdated README, with no false positives. It **missed** that picking the `Select year` option does nothing (recorded in #16). It was not a blind test: the Work log, which the agent receives through `CLAUDE.md`, already describes those fixes.
  - **Blind test**, on this branch, with a temporary helper in `common/helpers` (deleted afterwards) with six planted problems: no spec, a relative import, a comment that said the opposite of the code, `toFixed` to show hours, a task total calculated again and no final newline. Asked only to review the branch, it found the six, plus that the barrel did not export the file and that the Work log did not mention it. It reported no problems in the real changes of the branch.
  - **Cost.** Each of the two runs used between 80,000 and 100,000 tokens and took 3 to 4.5 minutes.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- The backlog now lives in GitHub issues, and the README only keeps one line per open issue (`chore/backlog-github-issues`; no code changes).
  - **Workflow.** The new `backlog-item` skill (`.claude/skills/backlog-item/`) records an item: it checks for duplicates, picks one label, shows the title, body, label and README line, and only creates the issue after approval. `CLAUDE.md` ("Ramas") and "Development workflow" say that the pull request that resolves an issue carries `Closes #N` and removes its line, and that one that only resolves part of it keeps both.
  - **Permissions** (`.claude/settings.json`). `gh issue list` and `gh issue view` are allowed; `gh issue create`, its alias `gh issue new` and `gh label create` always ask, in Bash and PowerShell. It is a guardrail, not a security boundary: `gh api` or `gh -R <repo> issue create` do not match. The rules match how the command starts, so `gh` has to be called by name, not by its full path. Antonio checked it: the 2 `gh label create` and the 11 `gh issue create` asked for permission, with only Yes/No, and `gh issue list` ran without asking (`gh issue view`, `gh issue new` and the PowerShell rules were not tried).
  - **Migration.** The 11 items became #4–#14, with two new labels, `tech-debt` and `security`. Each body has the text of the old item split into sections, with a short "Problem" sentence added to #4 and #13. #4 (sessions) was created first so that #7 could link it. The title, label and body of each issue were read back from GitHub and match what was sent.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.

### 2026-12-03
- The totals use the decimal separator of the browser, like the hour inputs (`feat/locale-decimal-separator`; backlog item, removed). Before, the inputs showed `0,5` in a Spanish Edge and the totals `4.50`. Antonio decided to follow the browser's language, without grouping thousands. Antonio checked it in a Spanish Edge: November 2026 shows `26,20`, `115,00` and `141,20`, days 1 to 3 show `4,50`, `7,50` and `6,50`, and the inputs show `0,5`. Typing `2,5` in day 2 of Task 1 works and updates the totals (day `9,50`, task `28,20`, month `143,20`). **Save** and the Excel export work as before, with numbers in the cells. The yearly summary shows `1861,20` and `7,13` for 2026 (with that change saved) and `1936,00` and `7,42` for 2025, with no thousands separator. Not checked with the browser in English or in Firefox.
  - **The change.** `createHoursFormatter(locale?)` (`common/helpers/common-helpers.ts`) builds the `Intl.NumberFormat` once and returns the formatting function. `formatHours` is `createHoursFormatter()`, so its signature and its callers (table and yearly summary) did not change. The literal `'0.00'` for 0 and NaN is gone, as it needs the separator of the locale too: `value || 0` is formatted instead.
  - **Which locale.** None is passed, so `Intl` uses the default one of the runtime. `navigator.language` was ruled out: it comes from the list of preferred languages, which can differ from the language the browser is displayed in, the one Chromium uses for the inputs.
  - **Limits.** The match can't be guaranteed without replacing the number inputs with text inputs and parsing them. Edge may give `Intl` the regional format of Windows when its language is the one of Edge (e.g. Edge in `es-ES` and Windows in `es-MX` could show a dot in the totals and a comma in the inputs), and Firefox may format the inputs following `<html lang="en">`. Neither was reproduced: the first is deduced from the Edge documentation and the second from old bug reports. That Chromium's inputs follow the browser's language also comes from old sources, and from what Edge shows here.
  - **Other places.** All the hours on screen go through `formatHours`: the task, day and month totals and the two figures of the yearly summary. There is no `toFixed` or `toLocaleString`, and no alert shows hours. The Excel writes numbers and did not change. The day labels stay in `en-US`.
  - **Tests.** The 13 formatting tests keep their inputs and expected outputs, now with `createHoursFormatter('en-US')`. There are 7 new ones with `es-ES`, and 1 that spies on `Intl.NumberFormat` to check that `formatHours` builds it once and with no locale. So no test depends on the language of the machine (Windows in Spanish, CI in English; on Windows, `LANG` does not change the locale of Node). `es-ES` does not group four-digit numbers even with grouping on, so `1859,20` is not enough: `12345.5` is the `es-ES` case that fails without `useGrouping: false`. Checked by removing it (one grouping test of each locale failed) and by passing `'en-US'` in `formatHours` (the spy test failed), then restored. That gives 17 files and 134 tests (before, 126).
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- Fixed the data loss when saving while the month is not loaded, second step (`fix/save-while-loading`; backlog item, removed). Antonio checked it in the browser. With `MOCK_MAX_DELAY_MS=10000`: **Save** does nothing during the first load or after changing the month (no `PUT`), the table is emptied and shows "Loading…", changing the month while saving shows "Saving in progress" and keeps the month, and a double click on **Save** sends a single `PUT`. With `MOCK_FAIL_RATE=0.5`: a failed load leaves the buttons greyed out with **Retry**, the selectors keep working and **Retry** ends up loading. With no variables: editing, adding, deleting, saving, exporting and creating an account work as before. With Narrator: the loading and its end are announced, **Save** is read as unavailable with the reason, the focus stays on the button after **Save**, and after **Retry** it does not jump to the start of the page.
  - **Options compared.** Blocking in the client, clearing the table and rejecting in the server. Clearing the table alone is not a fix: **Save** would send `[]`, a valid body that deletes the month, and the server check can't catch that either. The server check (first step) protects from any client; the block in the page covers what it can't see. The table is also cleared, so no tasks are shown under the title of another month.
  - **A status, not a boolean.** `SheetStatus` is `loading`, `ready`, `saving` or `error`, and only `ready` allows editing, adding, deleting, saving and exporting. With an `isLoading` flag, a failed load would turn it off and **Save** would be back over data that is not the month's. Only the latest load (`createLatestRequestTracker`) sets `ready` or `error`.
  - **Reset while rendering.** On a change of month, year or user, the page goes to `loading` and clears the tasks during the render, not in an effect: no frame shows them as editable under the new title.
  - **Save.** `saving`, then `loading` until the reload arrives, so nothing typed in between is overwritten. The month and the year can't be changed while saving: without unsaved changes they could, and the reload after **Save**, still for the old month, won as the latest request.
  - **Failed load.** It stays blocked, with a **Retry** button. The selectors, the yearly summary link and logout keep working, so the page is never a dead end.
  - **Accessibility.** `MonthStatus` keeps a `role="status"` region always mounted ("Loading December 2026…", "Saving…", the error and, visually hidden, "December 2026 loaded.") and moves the focus to it when **Retry** disappears. The table has `aria-busy`. Unavailable buttons use `aria-disabled` with `aria-describedby` pointing to the message, and the inputs `readOnly`, so the focus is not lost when **Save** is pressed. Their grey text meets WCAG AA (`--color-disabled-text` on `--color-disabled-background`).
  - **create-account** also uses `readJsonResponse` instead of its own copy.
  - **Tests.** `getSheetStatusMessage` and `getPeriodChangeWarning` (5, in `time-tracker.business.spec.ts`) and `month-status.component.spec.ts` (2): 17 files and 126 tests (before, 16 and 119). The page has no component test, as it would need `@testing-library/react` and `jsdom`.
  - **Not covered**, added to the backlog: leaving the page during a save and coming back before it ends, and a `PUT` that never answers.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- First step against the data loss when saving while the month is loading (`fix/save-while-loading`): the server rejects what it should not accept, and the client notices it. The client still lets **Save** be pressed at the wrong time (backlog item, updated).
  - **`res.ok`** (backlog item, removed). `readJsonResponse` (`common/helpers/request-helpers.ts`) rejects an HTTP error with the `error` of the body or with `Status <code>`. `getTrackerListMock`, `saveDashboardMock` and `getYearTaskListMock` use it (the last one had its own copy). It had to go together with the server check: without it the error object is truthy, so a rejected save would have shown "Dashboard saved successfully" and reloaded over the changes.
  - **Server.** `isDashboardOfPeriod` (`server-mock/src/validations.ts`): the `PUT` returns `400` before changing anything if the body is not a list or a task belongs to another month or year. The user sees "Error saving dashboard: Error: Every task must belong to month 12 of 2026" and keeps the changes. An empty list is still valid, since it is how all the tasks of a month are deleted, so it does not protect from an empty table saved before loading.
  - **Simulation.** `MOCK_FAIL_RATE` now answers with a JSON error, like a real API; it was plain text only because `res.ok` was not checked.
  - **Two more cases** found reading the code, added to the backlog item: **Save** during the first load deletes the month, and **Save** with no changes followed by a month change leaves the old tasks under the new title.
  - **Tests.** `readJsonResponse` (4, in `request-helpers.spec.ts`) and `server-mock/src/validations.spec.ts` (6): 16 files and 119 tests (before, 15 and 109). `tsconfig.test.json` now includes the specs of `server-mock`, so `tsc -b` type-checks them and what they import. The wiring in `index.ts` was checked with a throwaway script that replaced `serve` and called the app in memory, so no port was opened.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- Added CI with GitHub Actions and started working with branches (`chore/github-actions-ci`). `.github/workflows/ci.yml` has one job, `Lint, test and build`, that runs on every pull request to `main` and every push to `main`: `npm ci`, `npm run lint`, `npm run test:run` and `npm run build` on `ubuntu-latest`, with `actions/checkout@v7`, `actions/setup-node@v7` and a 10 minute timeout. No new dependencies. The backlog item was removed.
  - **Node.** `.nvmrc` has `26`, read by the workflow with `node-version-file`. According to the Node release schedule it is the Active LTS since 2026-10-28 (24 and 22 are in maintenance), and it is the major used locally. `engines` was not added: npm only warns, and it already warns from the `engines` of the dependencies. The prerequisites in "Getting started" were wrong (`^20.19.0 || >=22.12.0`): Vitest 5, concurrently 10 and ESLint 10 leave Node 20 out.
  - **Cache.** `cache: npm` caches the global npm cache, not `node_modules`, keyed by the root `package-lock.json`. The lockfile was created on Windows but includes the Linux binaries of Rolldown and Lightning CSS.
  - **Permissions.** `contents: read` for the whole workflow, and `persist-credentials: false` in the checkout, as the job never pushes.
  - **Concurrency.** `cancel-in-progress` is only true for pull requests, so that every push to `main` is checked. That alone was not enough: a concurrency group keeps at most one pending run by default, and a newer one replaces it even with `cancel-in-progress: false`. So the group is the ref on pull requests and the run id otherwise, which gives each push to `main` its own group.
  - **server-mock** is not installed: ESLint lints its sources without type information, `tsc -b` does not include it, it has no specs and nothing in `src/` imports it. That leaves its types unchecked, added to the backlog.
  - **Linux.** `scripts/run-vitest.mjs` needs no change: its regex only matches a drive letter, so a Linux path is left as it is, and the exit code of Vitest is propagated. The import paths of `src/` and `index.html` match the case of the files in git.
  - **Branch workflow.** `CLAUDE.md` has a new "Ramas" section, and the rule "no commits or push unless asked" was removed because it contradicted it. The README has a "Development workflow" section.
  - **Claude Code permissions** (`.claude/settings.json`). `"Bash(git switch -c *)"` was added to `permissions.allow`, so creating a branch no longer asks for permission; it does not cover `git switch <branch>` or `git switch -C`. Its wildcard also let through flags that discard uncommitted changes when a start point is given (`git switch -c x main -f`; with git 2.56, without a start point the changes were kept). So `permissions.deny` now blocks `git switch` with `--discard-changes` (and abbreviations like `--discard`), `-f` or `--force`, in any position. A flag at the end needs its own rule, because a trailing ` *` only matches nothing when it is the only wildcard of the rule. Not covered: short flags bundled together (`-qf`), which a pattern can't catch without also blocking branch names with an `f`; it is a guardrail, not a security boundary. Checked in a throwaway repository: Claude Code denied one command for each of the three flags, and a branch with `-f` inside its name (`fix/two-factor-pre-flight`) was created. `git push` stays denied.
  - Checks: `npm run lint`, `npm run test:run` (15 files, 109 tests) and `npm run build` pass, in the repository and in a clean copy of the files to be committed (`npm ci`, with no `.env` and no `server-mock/node_modules`), on Windows. The workflow itself has not run yet and its YAML was not validated with a parser (none is installed): the first run, on the pull request, will tell. The ruleset that makes the check required is set up in GitHub, not in the repository.

### 2026-12-02
- The alerts now reach screen readers. `Alert` was improved, not replaced. Antonio checked it in Edge: in DevTools both regions are in the DOM and empty before any message, with the expected computed roles (alert: assertive, status: polite, both atomic), and a repeated message replaces the paragraph; with Narrator, the login errors are read and read again when Login is pressed twice, "Wrong credentials" is read, the unsaved changes warning is read and repeated, and "Dashboard saved successfully" is read. The fallback of emptying and refilling the region was not needed.
  - **Before.** No role and no `aria-live`, and the component returned `null` without a visible message, so nothing was announced. All four pages already rendered `<Alert>` unconditionally. There are only two types (`isSuccess`): the only success is "Dashboard saved successfully"; validations, errors and the unsaved changes warnings are the other one.
  - **Roles.** Errors and warnings use `role="alert"` (assertive): the action failed or was blocked, so it interrupts. Success uses `role="status"` (polite): it is a confirmation and can wait. `aria-live` and `aria-atomic` are not added by hand, as both roles imply them.
  - **Always mounted.** `Alert` always renders two `div`, one per role, and puts the message in the matching one. A live region is announced reliably only if it is already in the DOM when its content changes. Two fixed regions instead of one whose role changes, because changing the role and the text at once is not reliable. No visual change expected: the region `div`s have no styles, and `.errorContent` (with its margin) is only rendered with a message. `alert.module.css` did not change.
  - **Same message twice.** From the code: while the first one was still visible, `hideAlert` set the same three values, so React did not touch the DOM and nothing would have been announced again (e.g. pressing ↓ twice on the month select with unsaved changes). `useHideMessage` now returns `alertId`, which grows on every call, and `Alert` uses it as the `key` of the paragraph, so a new node is added. The four pages pass it. Whether Narrator reads it again can only be checked with Narrator. If it does not, the next step is to empty the region and fill it again after a short delay.
  - **Tests.** `getAlertRole` (`alert.business.ts`) with `alert.business.spec.ts` (2), and `alert.component.spec.ts` (3), which renders `Alert` to a string with `react-dom/server`, so no new dependency. The 3 component tests failed against the old component. That gives 15 files and 109 tests (before, 13 and 104). The `key` is not covered: it needs a DOM.
  - **Backlog.** The item was removed. Two found on the way were added, not fixed: alerts hide after 3 seconds (WCAG 2.2.1), and logout can't be used with the keyboard. `CLAUDE.md` now says how to use `Alert`.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.
- Fixed the stale responses when the month or the year changes quickly (`time-tracker.page.tsx`). Done in two steps, so the bug could be reproduced before fixing it. Antonio reproduced it in the browser with the delay below before the fix, and checked the fix afterwards: quick ↓ ↑ changes always end with the tasks of the month in the title even when an older response arrives last, a reload after **Save** that arrives after switching to December is ignored, a failed stale request (the first StrictMode load) shows no alert, and a failure of the latest request does show it.
  - **Mock simulation (step 1).** `server-mock/src/simulation.ts`, wired in `index.ts`, adds two environment variables, both off by default: `MOCK_MAX_DELAY_MS` (every `/api/*` request waits a random time between 0 and that value) and `MOCK_FAIL_RATE` (probability that `GET /api/dashboard` fails with a `500` and a plain text body). The delay is registered after `cors()` so the `OPTIONS` preflight is not delayed, and the failure after the delay so it also arrives late. The failure has a text body on purpose: `getTrackerListMock` does not check `res.ok`, so a JSON error would show an empty table with no alert instead of reaching the `catch`. `simulation.ts` has a `/// <reference types="node" />` because `server-mock` has no tsconfig and it is the first file there that uses a Node global (`process`), which the editor did not find. It has no spec: it is wiring, not pure logic. It was checked in-process, with no server started: a throwaway script built a `Hono` with the same registration order as `index.ts` (a replica, not `index.ts` itself) and sent 40 `GET` with a delay of 400 ms and a rate of 0.5, which gave 16 ok and 24 `500`, with delays from 69 to 407 ms; the `PUT` never failed, the `OPTIONS` took 1 ms, and with no variables, invalid ones, or a rate of 5 (capped to 1) it behaved as expected. How to turn it on is in "Getting started".
  - **Options compared.** (1) An `ignore` flag in the cleanup of the effect is the usual React answer, but it only covers loads started by the effect. The reload after **Save** runs from an event handler, outside any effect, so it would need to go through the effect with a `reloadKey` state, and the logic is a closure that cannot be unit tested. (2) A request counter in a `useRef` covers both paths, because both call the same `loadedTrackerList`, with no change for the callers. (3) `AbortController` is the only one that cancels the network request, but it needs a `signal` through `api.ts`, `api-mock.ts` and `api-real.ts` of the page, the `AbortError` has to be ignored in the `catch`, `signal.aborted` still has to be checked (the response may have resolved already), and it cannot be tested without mocking `fetch`. The in-memory mock gets nothing out of cancelling. The counter was chosen, with its logic moved to a pure function. `AbortController` can be added on top of it when there is a real API.
  - **The fix.** `createLatestRequestTracker` (`common/helpers/request-helpers.ts`): `start()` registers a request and returns an `isLatest()` function, and `invalidate()` makes every pending request stale. `loadedTrackerList` calls `start()` and checks `isLatest()` at the beginning of both the `then` and the `catch`, so an old response is not applied, and an old failure shows no alert either (nor does an old empty result show "Failed to load tracker list"). The effect returns `() => requests.invalidate()`, which covers a change of month, year or user and the unmount, and also the reload of **Save** started with the previous month. `saveDashboard` did not change, and the alerts about the save itself are not filtered: they say whether it was saved. The tracker lives in a `React.useState(createLatestRequestTracker)` (lazy initializer, stable instance) so nothing reads `ref.current` during render; `useRef` was not tried. `request-helpers.ts` is exported from the helpers barrel.
  - **Tests.** `request-helpers.spec.ts` (7): a single request is the latest, a new one makes the previous stale, responses arriving out of order (two promises resolved by hand, the old one last: only the new one is applied), `invalidate`, a request started after `invalidate`, two independent trackers, and checking several times gives the same answer. With `isLatest` changed to `id > 0` (always true) 5 of the 7 failed; restored afterwards. That gives 13 files and 104 tests (before, 12 and 97). The page has no component test, because it would need `@testing-library/react` and `jsdom`.
  - **Yearly summary.** It makes its request with the same pattern, but it does not have the problem today: `year` comes from `TimeContext` and only changes with the selector of the time tracker, so it is constant while the page is mounted (and so is `user.id`). The only responses that can arrive late there are the ones of an unmounted page, which do nothing. It was left unchanged on purpose. If a year selector is ever added to that page, use `createLatestRequestTracker` the same way.
  - **Backlog.** The stale-response item was removed. Two problems found on the way were added, not fixed: the data loss when pressing **Save** while the new month is still loading (the first item, with steps to reproduce it using `MOCK_MAX_DELAY_MS`), and the missing `res.ok` check in `getTrackerListMock` and `saveDashboardMock`. `CLAUDE.md` now says that loads whose parameters change must use the tracker, and the two variables of the mock.
  - Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.

### 2026-12-01
- Updated the README screenshot again (`docs/image.png`, same path and name, so the README link did not change). The new one shows the year selector next to the month selector in the header.
- Fixed the rounding edge cases of `formatHours` (`common/helpers/common-helpers.ts`). It now uses a module-level `Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2, roundingMode: 'halfExpand', signDisplay: 'negative', useGrouping: false })` instead of `toFixed(2)`, and keeps the `value ? … : '0.00'` guard, so 0 and NaN still show `0.00`. `toFixed` rounds the binary value (`1.005` is stored as `1.00499…`), so `1.005`, `2.675`, `1.255` and `-2.675` showed `1.00`, `2.67`, `1.25` and `-2.67`. They now show `1.01`, `2.68`, `1.26` and `-2.68`: half away from zero, which is what `halfExpand` does. `-0.001` now shows `0.00` instead of `-0.00`. Three options were compared in Node 26 with 1.005, 2.675, 1.255, 8.345, -2.675, -0.001, 0, NaN, 7.5 and 0.1 + 0.2: `toFixed`, `Intl.NumberFormat`, and a custom rounding that appends `e2` to the number's string and uses `Math.round` on the absolute value. Intl and the custom rounding both gave the expected output in every case. The custom rounding was ruled out because it returns `NaN` for values that `String` writes in exponent notation, like `(0.1 + 0.2) - 0.3` (`5.55e-17`), which negative hours can produce. Intl groups thousands by default, which would show `1,859.20` for the 2026 yearly total with the current mock data, hence `useGrouping: false`. The only other change in the output is that `Infinity` would show `∞`, which can't happen. The 8 existing tests were not changed. Added 5 to `common-helpers.spec.ts`: `1.005` → `1.01`, `2.675` → `2.68`, `-2.675` → `-2.68`, `-0.001` → `0.00` and `1234.5` → `1234.50`. Before the fix, the first 4 failed with `toFixed`. The last one fails if `useGrouping: false` is removed (checked, then put back). That gives 12 files and 97 tests (before, 92). Expected values with the current mock data, calculated from `server-mock/src/mock-data.ts` and not yet checked in the browser: the yearly summary shows 1859.20 hours and an average of 7.12 for 2026, and 1936.00 and 7.42 for 2025. The 256.20 and 0.98 of the 2026-11-27 entry come from older mock data. November 2026 shows Task 1 `26.20`, Task 2 `115.00` and a month total of `141.20`. The backlog item about the decimal separator now only has to choose the locale and whether to group thousands. Checks: `npm run lint`, `npm run test:run` and `npm run build` pass, and the only `toFixed` left in `src/` is in a comment. The backlog item was removed.
- Finished the year selector (done by Antonio): the options come from `getYearRange(FIRST_YEAR, getDefaultYear())`, with `FIRST_YEAR = 2025` in `year-selector/years.ts`. Fixed the review findings: CSS module imported as `classes`, leftover comment removed, `Select year` and `Select month` options removed, `onChange` inline in both selectors, final newlines and LF line endings, and the month and year selects grouped in the header (`.selectors`, `display: flex; gap: 8px`). Checked in the browser: 2025 and 2026 listed, switching to 2025 changes the title, table, Excel name (`time-tracker-2025-11.xlsx`) and yearly summary with a single `GET`, and unsaved changes block the change.
- Added the year selector (done by Antonio, not by Claude). `YearSelector` (`src/pages/time-tracker/components/year-selector/`) sits next to `MonthSelector` and works the same way: it reads the year from `TimeContext` and calls `onYearChange`, and the page's `handleYearChange` calls `setYear`, unless there are unsaved changes, in which case it shows an alert and the year does not change. The years are hardcoded for now (2025 and 2026). The title, the table, new tasks, **Save**, the Excel export (sheet and file name) and the yearly summary already used the year of `TimeContext`, so they follow the selected year with no other changes. Changing the year makes a single `GET` (the reload effect depends on `loadedTrackerList`, which only changes with the month, the year or the user).
- Added `getYearRange(firstYear, lastYear)` to `common/helpers/time-helpers.ts` (done by Claude): it returns every year from the first to the last, both included, in ascending order, or `[]` if the first is after the last. It is pure: it doesn't read the current date, the caller passes the last year. It is not used yet: Antonio will replace the hardcoded years of the selector with `getYearRange(FIRST_YEAR, getDefaultYear())`, which uses the same reference year as the `TimeProvider` (2026 in mock mode, the current year otherwise). Added 3 tests to `time-helpers.spec.ts` (a range, a single year and a reversed range), so 12 files and 92 tests (before, 89). Claude reviewed the selector: the fixes still to do are in the backlog item "Finish the year selector", and two older problems found during the review were added to the backlog (stale responses when changing month or year quickly, and alerts not announced to screen readers), together with getting the years from `GET /api/years` when there is a real API. Checks: `npm run lint`, `npm run test:run` and `npm run build` pass.

### 2026-11-30
- Updated the README screenshot (`docs/image.png`, same path and name, so the README link did not change). The new one shows the current app: the darker header, footer and button colors, the logged-in user's name (`user1`) and the "Yearly summary" link.
- Moved `getRoundPerTwoDigits` from `src/common/components/table/table-business.ts` to `src/common/helpers/common-helpers.ts` and renamed it `formatHours`, with no behavior changes: the body is the same (`value ? value.toFixed(2) : '0.00'`). It was used by the table (task, day and month totals) and by the yearly summary (year total and average), which imported it from `@/common/components` through the table barrel. It now sits next to `getMonthName`, the other helper that turns a number into text for the UI. `totals-helpers.ts` keeps only calculations that return numbers. The old name was misleading: "Per" should be "to", "Digits" could mean significant digits, and the function returns a formatted string, not a rounded number. `table-business.ts` and its spec were deleted, and `@/common/components` no longer exports the function. The 2 tests moved to `common-helpers.spec.ts`, and 6 were added: a whole number, carrying when rounding up, `0.1 + 0.2`, zero, NaN and a negative number. That gives 12 files and 89 tests (before, 13 and 83). Checks: `npm run lint`, `npm run test:run` and `npm run build` pass. The Grep tool finds a single `formatHours` definition and a single `toFixed` in `src/`, no `getRoundPerTwoDigits` or `table-business` left, and no page that imports another page: the only `@/pages/` import is the yearly summary's import of its own `yearly-summary.vm`, and there is no import of the `@/pages` barrel and no `../../`. Two edge cases found during the review were not fixed and went to the backlog: `toFixed` rounds the binary value (`1.005` → `1.00`), and tiny negative values show `-0.00`, which can happen because the hour inputs accept negative numbers. `CLAUDE.md` now says where the formatting lives. The backlog item was removed.
- Unified the duplicated API models (type-only change, no behavior changes). `DashboardModel`/`WorkedHoursModel` of the time tracker and the yearly summary were identical field by field (same names, types and order, nothing optional), and so were `User`/`UserCredentials` of login and create-account (the only difference was a missing final newline). `DashboardModel`, `WorkedHoursModel` and `User` now live once in the new `src/common/api/api-model.ts` (barrel `src/common/api/index.ts`). It is a separate folder from `src/common/model`, which keeps only the view models, and it is not exported from `src/common/index.ts`, so `@/common` does not expose API models to the UI. Each page keeps its `api/api-model.ts`, so the page anatomy does not change and the API files, mappers and specs import the same paths as before. The file now re-exports the shared types with `export type { ... } from '@/common/api'` (`verbatimModuleSyntax` requires `export type`), so a page whose endpoint ever returns a different shape only has to replace that line with its own interface. `User` is shared because both endpoints return the same user (`mapWorkerToUser` in the mock). `UserCredentials` is still defined in login and create-account on purpose: it is identical today, and the mock reads both bodies with the same type, but they are the bodies of two different requests and sign-up will probably need more fields. A comment in both files says so. The view models (`login.vm.ts`, `create-account.vm.ts` and the `User` of `user-context.ts`) did not change, and neither did `server-mock`, which does not import these types. Checks: `npm run lint`, `npm run test:run` (still 13 files and 83 tests) and `npm run build` pass, and the 13 files of `dist/assets` are byte-identical (sha256) to a build made before the change. `rg` finds `DashboardModel` and `WorkedHoursModel` defined only in `src/common/api/api-model.ts`, only the 4 `api/api-model.ts` import `@/common/api`, and no page imports another page (`@/pages/<other page>`, the `@/pages` barrel or `../../`). While checking, `rg "@/common/api" src` run from Git Bash found nothing, although the 4 re-exports are there: `rg` is a native `.exe`, and MSYS turns arguments that start with `/` or `@/` into Windows paths (`@C:/Program Files/Git/common/api`), so the search silently matches nothing. Checked by printing the arguments a native program receives. Patterns that don't start that way, like `from '@/pages/...` in the cross-page check, are passed unchanged, so that check was valid; it was run again with `MSYS_NO_PATHCONV=1`, with a positive control (the yearly summary's import of its own `@/pages/yearly-summary/...`) and a negative one. Added to the Gotchas of the README and `CLAUDE.md`, which now says to search with the Grep tool or prefix `rg` with `MSYS_NO_PATHCONV=1`. The `new-page` skill now says to re-export a shape that already exists in `@/common/api` instead of redefining it, and its verify step uses `npm run test:run` instead of `npx vitest run`, which fails on Windows with a lowercase drive letter. `CLAUDE.md` now records where shared API models live and that pages must not import from each other. The backlog item was removed.
- Moved the Vitest globals types to their own tsconfig for the specs. `tsconfig.app.json` now has `"types": ["vite/client"]` and `"exclude": ["src/**/*.spec.ts"]`. The new `tsconfig.test.json` extends it and only includes `src/**/*.spec.ts`, with `"types": ["vite/client", "vitest/globals"]` (the array replaces the inherited one, it is not merged), its own `tsBuildInfoFile` (`tsconfig.test.tsbuildinfo`) and `"exclude": []`, because `include` and `exclude` are inherited when they are not set, and the inherited exclude would leave the project empty. `tsconfig.json` now references it, so `tsc -b` still type-checks the specs and Vite's `resolve.tsconfigPaths` still resolves `@/` in them. `--listFilesOnly` shows that the app project has no spec and no `vitest/globals.d.ts`, and the test project has the 13 specs and `vitest/globals.d.ts`. Checked with two probes, undone with `git restore`: a `describe` in `time-tracker.business.ts` makes `npm run build` fail with `Cannot find name 'describe'` (TS2593), and `const x: number = 'a'` in a spec makes it fail with TS2322. ESLint is not type-aware, so it was not affected: it still lints the 13 specs. `vite.config.ts` and the tests did not change: still 13 files and 83 tests. The backlog item was removed.
- Enabled Vitest globals. `vite.config.ts` now has `test: { globals: true }` and a `/// <reference types="vitest/config" />` line, which adds `test` to Vite's `UserConfig` type so `tsc -b` accepts it (`defineConfig` still comes from `vite`). `tsconfig.app.json` now has `"types": ["vite/client", "vitest/globals"]`. The `import { ... } from 'vitest'` line was removed from all 13 specs. Nothing else in the tests changed: still 13 files and 83 tests. ESLint needed no changes, because `tseslint.configs.recommended` turns off `no-undef` for TypeScript files. Since `tsconfig.app.json` covers all of `src`, the global test types are also visible to non-test files when type-checking, but they are not defined at runtime outside Vitest. `CLAUDE.md` now says not to import them from `'vitest'`. The backlog item was removed.

### 2026-11-27
- Added the yearly summary page (`/yearly-summary`, protected, with header and footer). It shows two figures for the year of `TimeContext` in a `<dl>`: the total hours worked in the year and the average hours per working day, that is, the total divided by the Monday-to-Friday days of the whole year (261 in 2026). The average counts every working day of the year, also the ones still to come and bank holidays. Both figures are shown with `getRoundPerTwoDigits`, which the table barrel now exports. The new mock endpoint `GET /api/summary?userId=&yearId=` returns every task of the user in that year, or `400` if a parameter is missing or not an integer. `yearly-summary.business.ts` calculates the figures with the helpers of `@/common/helpers` (`getDaysInMonth`, `isWeekend` and `getTaskTotal`), so, like the table, it only counts the days of each task's month and includes weekend hours. It also leaves out tasks of other years and tasks with a month outside 1–12, because `getDaysInMonth(13, year)` would return the days of January of the next year. The mapper maps the tasks to the shared `DashboardVm`. `TimeProvider` moved from `TimeTrackerScene` to `RouterComponent`, so both pages share the month and year and the time tracker keeps its month when you come back. `UnsavedChangesProvider` stays in the scene. The time tracker has a "Yearly summary" link, which asks for confirmation if there are unsaved changes (the summary only shows saved data), and the summary has a link back. The browser's back button does not ask for confirmation: `useBlocker` needs a data router, and the app uses `BrowserRouter`. With the mock data, 2026 shows 256.20 hours and an average of 0.98. Added `yearly-summary.business.spec.ts` (11 tests) and `yearly-summary.mapper.spec.ts` (3 tests).
- The table rows now render one cell per day of the month instead of one per `workedHours` entry, and editing a cell works whatever the data. `RowTable` gets the same `days` as the header from `BodyTable` (the `daysInMonth` prop is gone) and builds each cell from the column date: `getTaskHoursByDay` for the value, `isWeekend` and `getLongDayLabel` for the disabled state and the `aria-label`. It no longer uses `useTimeContext`. Editing now goes through the new `updateTaskHoursByDay` (`time-tracker.business.ts`), which replaces the `updateWorkedHours` of the page: it leaves a single entry for the edited day with the typed value, creating it if the day had none and removing the duplicates, keeps every other entry as it is and returns them sorted by day. The entry uses the task id (`track.id`), not the `taskId` of the old entry. Before, with data from the backend that did not have exactly one entry per day in order: a duplicated day added a cell and shifted the rest of the row, and editing it set every entry of that day, so typing 4 gave 8; a missing day removed a cell and could not be edited (with one cell per day, the input would have stayed at 0); an out-of-month `dateId` added a cell for a day of the next month that did not count in the total; unordered entries showed values under the wrong day. Out-of-month entries are now not shown and not counted, and they are sent back unchanged on **Save**. Normalizing the data in `mapToVm` (one entry per day) was ruled out: it would delete on the next save entries the user never touched, it would put business logic in the mapper, and editing would still depend on every task going through it. Added 6 tests for `updateTaskHoursByDay` to `time-tracker.business.spec.ts` (normal day, duplicated day, missing day, out-of-month entries, a different `taskId` and no mutation of the original task). Each one also checks `getTaskHoursByDay` or `getTaskTotal` after editing. There are no component tests, since they would need `@testing-library/react` and `jsdom`. The backlog item was removed.

### 2026-11-26
- Unified the day labels and the weekend detection (step 2 of unifying the totals and the labels). `src/common/helpers/time-helpers.ts` now holds the module-level `Intl.DateTimeFormat` formatters and three helpers: `getShortDayLabel` (`1 Sun`, used by the table header and, through `getDaysOfMonth`, by the Excel header), `getLongDayLabel` (`Monday, November 2`, the `aria-label` of the hour inputs) and `isWeekend`, which uses `getDay()` (0 = Sunday, 6 = Saturday) instead of comparing the weekday name, so it no longer depends on the `en-US` output. `head-table.component.tsx` and `row-table.component.tsx` no longer call `toLocaleDateString`, which built a new ICU formatter on every call: 30 per render in the header and up to 3 per hour cell in each row (two for the weekend check, one for the `aria-label`), so every keystroke rebuilt hundreds of them. No `toLocaleDateString` is left in `src/`. `getDaysOfMonth` stays in `time-tracker.business.ts` because only the Excel uses it. It is now `getDaysInMonth(...).map(getShortDayLabel)` and still returns `[]` for a month outside 1–12. The output is the same: its 3 tests and `time-tracker.excel.spec.ts` were not changed and still pass. Added 4 tests to `time-helpers.spec.ts` (`getShortDayLabel`, `getLongDayLabel` and two for `isWeekend`). The backlog item was removed.
- Unified the totals of the table and the Excel export (step 1 of the backlog item; the day labels are still pending). The new `src/common/helpers/totals-helpers.ts` has `getTaskHoursByDay`, `getDayTotal`, `getTaskTotal` and `getMonthTotal`, which return numbers and are used by both. They replace `getTotalWorkedHoursPerTask`, `getTotalWorkedHoursPerDay` and `getTotalWorkedPerTotal` from `table-business.ts`, which now only keeps the rounding (`getRoundPerTwoDigits`), and `getDailyTotals`, `getGrandTotal`, `getWorkedHoursByDay` and `getTotalHours` from `time-tracker.business.ts`, which now only keeps `getDaysOfMonth`. They follow the rules the Excel already used, so only the table changes, and only in two edge cases: a day total adds up every entry of that day (`filter`; the table used `find` and only counted the first one), and a task total only counts the days of the month, `dateId` 0 to days − 1 (the table added up every entry). The month total is the sum of the task totals, which is also the sum of the day totals. Nothing changes with the mock data, which has exactly one entry per day. `RowTable` gets the new `daysInMonth` prop from `BodyTable`. The two suites were merged into `totals-helpers.spec.ts`: the 17 total tests became 11, because 5 cases were in both suites and the multi-task day total covers the table's single-task one. 3 new tests cover the edge cases: several entries on one day, hours outside the month, and a month total equal to the sum of the day totals. `time-tracker.excel.spec.ts` was not changed and still passes.
- Fixed the intermittent 5000 ms timeout of the first `getDaysOfMonth` test. `getDaysOfMonth` (`time-tracker.business.ts`) now formats the weekday with one module-level `Intl.DateTimeFormat('en-US', { weekday: 'short' })` instead of calling `toLocaleDateString('en-US', { weekday: 'short' })` for every day. The output is the same (`1 Sat`, `2 Sun`...). Calling `toLocaleDateString` with options builds a new ICU formatter each time.
  - **Measurements before the fix.** Machine: i7-6500U, 2 cores / 4 threads, 8 GB RAM. Vitest 5.1 uses 3 workers by default with `vitest run`. The data come from 50 runs of temporary probes, since deleted, with the machine idle:
    - The first `toLocaleDateString` call in a fresh worker costs ~25 ms. That is the cold load of ICU, and it is ~75% of the test. The other 29 calls take ~3 ms. With a reused formatter they take ~0.1 ms, and the cold creation moves to the module import, which has no timeout.
    - The test took 33 ms (median) alone, 47 ms with the Excel spec, and 74 ms (median) / 235 ms (max) with the full suite. With parallel workers it always overlapped the Excel spec's import of `exceljs`, which took ~1 s, not the ~11 s noted in the backlog.
    - With `--maxWorkers=2` the test took 46 ms, and the suite took the same time. Without file parallelism it took 33 ms, but the suite was 60% slower.
    - Warming up Intl before the tests brought the test down to 11 ms.
  - **The timeout never reproduced with the machine idle.** Every time it failed, `npm run dev:all` was running.
  - **After the fix**, the test takes 3.4–4.4 ms with the full suite.
  - Added a test that checks the labels: June 2024 starts with `1 Sat`…`7 Fri` and ends with `30 Sun`. The existing tests were not changed. The backlog item was removed.
- The Excel file name now includes the year: `getExcelFileName(month, year)` returns `time-tracker-YYYY-MM.xlsx` with the month always padded to two digits (e.g. `time-tracker-2026-11.xlsx`, `time-tracker-2026-03.xlsx`), so files from different years no longer collide. `exportTimesheetToExcel` passes the year. An invalid month is not validated and goes into the name as it is (`13` → `time-tracker-2026-13.xlsx`). In `time-tracker.excel.spec.ts` only the file name tests were updated (`getExcelFileName`, the invalid month case and `link.download` in `exportTimesheetToExcel`), and a test for a single-digit month was added. The backlog item was removed.

### 2026-11-25
- Replaced the relative imports that left their folder with the `@/` alias (import paths only, no logic changes). `src/pages/index.ts` now exports `create-account`, so `create-account.scene.tsx` imports `CreateAccountPage` from `@/pages` like the other scenes. `app-layout.tsx` now imports from `@/common/components` and `header.component.tsx` from `@/common/context`. The only `../` imports left in `src/` are `../login.vm` and `../create-account.vm` in the two form components, which stay inside their page. The backlog item was removed.
- Fixed the low color contrast reported by Lighthouse. All text/background pairs now meet WCAG AA (4.5:1), measured with the WCAG 2.x formula against the `#f8f9fa` text. Each new color keeps the hue of the old one and is only darker, so the look changes: header and footer `#219ebc` → `#176e83` (2.98 → 5.54:1, and the header icons 3.14 → 5.84:1), Save button `#9b5de5` → `#8438df` (3.91 → 5.52:1), Generate excel button `#40916c` → `#327054` (3.63 → 5.56:1), success alert `#27a300` → `#1c7500` (3.15 → 5.54:1), error alert and 404 title `#ff595e` → `#bd2f34`, with saturation lowered to 60% so it stays closer to the old coral (2.91 → 5.50:1), and the links on the login and 404 pages `#007bff` → `#0065d2` on white (3.98 → 5.54:1). The Add Task, Login and Create Account buttons keep `#3900f5` (7.99:1). The colors are now CSS variables in `:root` in `index.css` (`--color-primary`, `--color-text-on-color`, `--color-accent`, `--color-save`, `--color-excel`, `--color-success`, `--color-danger`, `--color-link`), and the `.module.css` files use them instead of hex values. The backlog item was removed.
- Replaced the deprecated `React.FormEvent<HTMLFormElement>` with `React.SubmitEvent<HTMLFormElement>` (the type the `@types/react` `@deprecated` note recommends, and the one `onSubmit` already uses) in the submit handlers of `login.page.tsx` and `create-account.page.tsx` and in the `Props` of `login-form.component.tsx` and `create-account-form.component.tsx`. Type-only change, no logic changes. No `FormEvent` is left in `src/`. The backlog item was removed.
- Fixed the Chrome DevTools "Issues" warnings and the Lighthouse label audits, with no behavior or style changes. The totals row now shows plain text in a `<span>` styled like the disabled inputs it replaces. Task inputs have a `name` and an `aria-label` (`Task name`, and `Hours for <task> on <Monday, November 3>` for hours). The delete icon's `alt` is `Delete <task>`. The month `<select>` has `name="month"` and `aria-label="Month"`. Login and create-account inputs have `autocomplete` (`username`, `current-password`, `new-password`). The backlog item was removed, and the contrast issues Lighthouse also reports were added to the backlog.

### 2026-11-24
- Extracted the Excel generation from `time-tracker.page.tsx` into `time-tracker.excel.ts` (`buildTimesheetWorkbook`, `downloadFile`, `exportTimesheetToExcel`, `getExcelFileName`) and added `time-tracker.excel.spec.ts` (17 tests, Node environment with the DOM download APIs stubbed). `exceljs` is still loaded with a dynamic `import()` (main chunk 277.78 kB, `exceljs` chunk 929.37 kB). The page now only calls `exportTimesheetToExcel` and shows an alert on error: the failure message changed from `Error loading Excel library` to `Error generating Excel file`, and it now also covers failures when writing the file. The backlog item was removed.
- Modernized `tsconfig.app.json`: removed the deprecated `baseUrl` and the `ignoreDeprecations: "6.0"` that silenced it, and `paths` is now `"@/*": ["./src/*"]`. Vite's `resolve.tsconfigPaths` still resolves `@/` (checked with `npm run build` and `npm run test:run`; no other deprecation was hidden). The backlog item was removed.
- Unified file naming (no logic changes): `login-scene.tsx` → `login.scene.tsx`, `actions-component.tsx` → `actions.component.tsx`, `login.mappers.ts` → `login.mapper.ts`, and the `login/component/` and `create-account/component/` folders → `components/`. Also renamed `pages/notFound/` → `pages/not-found/` so every page folder is kebab-case. Imports and the README project tree were updated, and the backlog item was removed.
- Fixed the typo `mapUserToUserCredencials` → `mapUserToUserCredentials` in `login.mapper.ts` and its usage in `login.page.tsx`. Done manually by Antonio (not by Claude); checked with `npm run build` and by logging in from the browser. The backlog item was removed.

### 2026-11-23
- Fixed the `// Arrangemodel.Dashboard[]` comment in `time-tracker.mapper.spec.ts`: it is now `// Arrange`, like the rest of the spec. The backlog item was removed.
- Removed the unused `src/core/router/protected-route.tsx`. The app only uses `ProtectedRoute` from `protected-router.component.tsx`, and nothing imported the old file. The backlog item was removed.
- `hideAlert` in `useHideMessage` now keeps the timer id in a `useRef` and calls `clearTimeout` before starting a new one, so a new alert is no longer hidden early by the timer of the previous one. The pending timer is also cleared when the component unmounts. The backlog item was removed.
- Removed the `vite-tsconfig-paths` dev dependency: the `@/` alias is now resolved by Vite's native `resolve.tsconfigPaths: true` in `vite.config.ts`. No tsconfig changes were needed. README "Path aliases" section updated and the backlog item removed.
- `exceljs` is now loaded with a dynamic `import('exceljs')` inside `generateExcelFile` (`time-tracker.page.tsx`), so it is no longer in the main bundle: the main chunk went from 1,205 kB to 278 kB and `exceljs` is a separate ~929 kB chunk downloaded on the first export. If the chunk fails to load, an error alert is shown. The build still warns about that lazy chunk, which is expected.
- Moved `DashboardModel` and `WorkedHoursModel` from `src/common/model` to `src/pages/time-tracker/api/api-model.ts`, following the page anatomy. `DashboardVm` and `WorkedHoursVm` stay in `src/common/model` because the shared table uses them.

### 2026-11-20
- Added the `test:run` script (`scripts/run-vitest.mjs`): runs `vitest run` with the cwd drive letter normalized to uppercase, which fixes the "Cannot read properties of undefined (reading 'config')" failure on Windows. The Stop hook, `CLAUDE.md` and the README now use it.
- Added the `dev:all` script (with the `concurrently` dev dependency) to start the frontend and the mock API with one command. README updated.
- Fixed the `react-hooks/exhaustive-deps` warning in `time-tracker.page.tsx`: `hideAlert` in `useHideMessage` is now memoized with `React.useCallback`, `loadedTrackerList` is wrapped in `React.useCallback`, and the reload effect depends on `[loadedTrackerList]`.
- Fixed swapped contents of `dashboard-model.ts` and `dashboard-vm.ts` in `src/common/model`: the API models are now in `dashboard-model.ts` and the view models in `dashboard-vm.ts`.

### 2026-11-18 / 2026-11-19
- Fixed the build (`tsconfig.json` paths, unused parameters in `api-real.ts`).
- Fixed users being logged in when account creation failed. API errors now throw and show the server message.
- Mock server: `create-account` validates fields and rejects duplicate users (`400` / `409`).
- Deleting a task no longer discards unsaved edits.
- Added unsaved changes protection (month change, logout, closing the tab) through `UnsavedChangesContext`.
- Split contexts into `*-context.ts` and `*-provider.tsx` to fix Fast Refresh lint errors.
- Adding and deleting tasks is now local until **Save**, consistent with editing hours. Removed the `POST /api/dashboard` and `DELETE /api/dashboard/:taskId` endpoints and their API functions.

### 2026-11-17
- Fixed line breaks in alert messages (`white-space: pre-wrap` in `alert.module.css`).
