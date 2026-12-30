---
name: new-page
description: Scaffold a new page in time-tracker following the project's page anatomy (api mock/real, vm, mapper, validations, page, scene, route and mock-server endpoint). Use when the user asks to create a new page, screen or route.
---

# New page

Create a new page that follows exactly the same structure as the existing pages.
Use `src/pages/login/` (form + API call) and `src/pages/time-tracker/` (data loading + saving) as reference implementations. Read them before writing anything.

## 1. Clarify first
Before creating files, confirm with the user:
- Page name (kebab-case, e.g. `user-profile`) and route path
- Public or protected route
- Whether it needs an API (which endpoints, request/response shape, and whether any is public: they are protected unless said otherwise)
- Whether it shows the header (`isLoggedIn` in `AppLayout`)

Then show a short plan (list of files to create or modify) and wait for approval.

## 2. Files to create in `src/pages/<name>/`
- `api/api-model.ts`: API interfaces. If a shape already exists in `src/common/api/api-model.ts`, re-export it (`export type { DashboardModel } from '@/common/api';`) instead of redefining it. Never import from another page
- `api/api-mock.ts`: `fetch` against the relative `/api/...` (same origin, through the proxy of Vite), throw `Error` when `!response.ok` (`readJsonResponse`). Never send a `userId` in the URL or the body: a request with data of a user, reads included, sends `headers: getSessionHeaders(userId)`
- `api/api-real.ts`: same signatures, `throw new Error('Not implemented')`, unused params prefixed with `_`
- `api/api.ts`: picks mock or real with `import.meta.env.VITE_IS_MOCK === 'true'`
- `api/index.ts`: `export * from './api';`
- `<name>.vm.ts`: view models + `empty...` defaults
- `<name>.mapper.ts`: model ⇄ vm mapping (the UI never uses API models directly)
- `<name>.validations.ts` (if there is a form)
- `<name>.business.ts` (if there is pure logic)
- `components/<part>/<part>.component.tsx` + `<part>.module.css` + `components/index.ts`
- `<name>.page.tsx` + `<name>.module.css`: `export const XxxPage: React.FC`
- `index.ts`: `export * from './<name>.page';`
- A `*.spec.ts` for every mapper, validations and business file (Vitest, `it('Should ...')`, Arrange/Act/Assert)

## 3. Wire it up
- `src/pages/index.ts`: export the new page
- `src/scenes/<name>.scene.tsx`: `AppLayout` + providers + page. Export it from `src/scenes/index.ts`
- `src/core/router/routes.ts`: add the path to `SwitchRoutes` and `switchRoutes`
- `src/core/router/router-component.tsx`: add the `<Route>`, wrapped in `ProtectedRoute` if it is private

## 4. Mock server (only if there is an API)
- `server-mock/src/routes.ts`: add the route
- `server-mock/src/api-model.ts`: add the types
- `server-mock/src/app.ts`: add the handler inside `createApp()` (validate input, return 400/409 like `create-account`), and its tests in `app.spec.ts`
- The endpoint is protected without doing anything (`server-mock/src/auth.ts`): take the user from `context.get('userId')` and, after any wait, `find` it again and answer `answerSessionEnded` if it is gone. Add it to the list of protected endpoints of `app.spec.ts`. `auth.ts` has two lists for the exceptions: the public endpoints, and the ones that need a session but not the `X-Expected-User-Id` header because they have no data of a user (`/api/me`, `/api/holidays`)

## 5. Verify
Run and fix until all pass:
1. `npm run lint`
2. `npm run test:run` (not `npx vitest run`, which fails on Windows with a lowercase drive letter)
3. `npm run build`
4. `npm run typecheck:api-server`, if you changed `server-mock/` (`npm run build` does not type-check all of it)

Finally, document the new route and endpoints in the README (Routing, Mock API and Testing tables, plus a Work log line), and summarize the created files to the user.
