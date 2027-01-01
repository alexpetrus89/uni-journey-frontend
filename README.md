# UniJourney frontend

Angular 22 single-page application of UniJourney (students, professors, administrators).
The backend lives in `uni-journey-backend`; its README explains how to start the whole stack.

- **Stack:** standalone components, signals and `rxResource`, zoneless change detection,
  HAL (HATEOAS) client: a button is shown only when the backend sends the link for that action.
- **University:** name, logo, colour, contacts and notices are read from the backend before the first page
  (`core/institution`); the palette is made from one colour, with a contrast that WCAG AA accepts.
  Its rules (limits, thresholds, calendar) come from the backend too, and an administrator writes those of the years to come.
- **Quality:** ESLint, Vitest unit tests with coverage thresholds, Playwright end-to-end tests
  with axe accessibility checks (WCAG 2.1 A/AA), npm audit and CodeQL in CI.
- **Errors:** uncaught errors and failed API calls (5xx, network) are reported to the backend
  (`POST /api/v1/client-errors`), which counts them and raises a Grafana alert on spikes.

## Development

```powershell
npm ci
npm start          # ng serve on http://localhost:4200, /api proxied to the backend on 8081
```

Use the app through nginx (http://localhost, started by the backend's `start.ps1`): it is the same
origin as in production, with the security headers and the monitoring tools.

| Command | What it does |
|---|---|
| `npm test` | unit tests (Vitest) |
| `npx ng test --coverage --watch=false` | unit tests with the coverage report and thresholds |
| `npm run lint` | ESLint |
| `npm run build` | production build, Italian and English |
| `npm run e2e` | Playwright against a running backend with the dev seed (see `e2e/support.ts`) |

## Production image

`Dockerfile` builds both locales and serves them with unprivileged nginx on port 8080 (Italian at
`/`, English at `/en/`, SPA fallback per locale). Pushing a `vX.Y.Z` tag runs
`.github/workflows/release.yml`, which scans the image, publishes it to GHCR and signs its provenance.
How to verify it before running it: `docs/RELEASING.md` in the backend repository.

## Languages (i18n)

The UI ships in Italian (default, served at `/`) and English (served at `/en/`), using
`@angular/localize`. English is the source language written in the templates and code.

- Mark template text with `i18n` (attributes with `i18n-<attr>`) and strings in TypeScript with
  `` $localize`...` ``. Name interpolations: `` $localize`Grade for ${name}:name:` ``.
- After adding or changing text, extract and translate:
  1. `npx ng extract-i18n` updates `src/locale/messages.xlf` (do not edit it by hand);
  2. copy each new `<unit>` into `src/locale/messages.it.xlf` and add the Italian `<target>`.
- Builds fail on a missing Italian translation (`i18nMissingTranslation: error`), so CI catches
  forgotten strings.
- `npm start` serves Italian only; `npx ng serve --configuration english` serves English at `/`
  (the Playwright suite uses it). `ng build` (production) builds both, in `dist/.../browser/it` and
  `browser/en`; the Docker image serves them at `/` and `/en/`.
- The language link in the top bar reloads the page in the other build, keeping the route.
