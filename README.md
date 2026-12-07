# UniJourneyFrontendApp

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 18.0.3.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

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

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
