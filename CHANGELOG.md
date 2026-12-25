# Changelog

Notable changes to `@particle-academy/job-board`.

**BREAKING** marks anything that can stop working on upgrade. This package is
pre-1.0, so breaking changes land in MINOR releases — read those entries before
upgrading.

---

## [Unreleased]

### Added

- Docs: `formatPay` prints a `0` minimum as given, so map an unknown minimum from
  an outside job feed to `null`. Behaviour is unchanged; nothing to do.

## [0.8.0] - 2026-12-22

### Security

- **BREAKING: axios 1.21.0 or later is required** (it was any 1.x). Older versions
  can crash while cleaning up a cancelled request (GHSA-6746-99mh-37fc), though only
  in a page that another flaw has already tampered with. **What to do:** run
  `npm install axios@latest`. Nothing in this package's API changed.

## [0.7.0] - 2026-12-22

### Changed

- **The neutral colours follow the theme too.** The contact callout on `JobDetail` painted react-fancy's fixed `zinc` hue; it now reads `--fancy-border-strong`, `--fancy-text` / `--fancy-text-dark` and the `--fancy-p-neutral-*` primitives, each falling back to the exact colour it painted, so nothing looks different until a theme sets them. The employment-type badges drop `color="zinc"`, which was already Badge's default. Nothing to do on upgrade. A source scan test (`tests/theme-tokens.test.tsx`) now fails on any fixed colour class, hex or hue prop.

## [0.6.0] - 2026-12-21

### Changed

- **BREAKING: needs `@particle-academy/react-fancy` 6.33.0 or newer** (peer range `>=6.33.0 <7.0.0`, was `>=4`), the release that added the intent colours used below. **To do:** `npm install @particle-academy/react-fancy@^6.33.0` before or with this upgrade.
- **BREAKING: `postingStatusColor()` and `applicationStatusColor()` return intents.** `green` is now `success`, `red` is `danger` and `blue` is `info`; `zinc` is unchanged. **If you only pass the result to a react-fancy `color` prop, do nothing.** If you compare it (`=== 'green'`) or use it as a key, use the new names; TypeScript flags both.
- **Every colour follows the theme.** The components passed fixed hues to react-fancy, which a theme cannot restyle. They now pass intents: published, hired and "You have applied" are `success`; closed, rejected, withdrawn and submit errors are `danger`; shortlisted and Remote are `info`; the publishing notice is `warning`.

  **What looks different by default:** the published, hired and "You have applied" badges move from green to emerald, and the Remote badge on a posting moves from green to blue, because it is information about the job and not a result. Everything else paints the same hue as before until a theme sets `--fancy-p-*`.

## [0.5.1] - 2026-11-19

### Changed

- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.
- Rebranded the display name to Fancy Dev Kit (README and package description). Package names, the npm scope, URLs and the `fancy-ui` MCP id are unchanged.
- **Docs:** `AGENTS.md` is now the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. The contributor notes it held moved to `CONTRIBUTING.md`, and `CLAUDE.md` is now a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.
- CI: re-pin org third-party allowlist to 2614224

### Fixed

- **CI had been red since the `ApplyForm` slot commit, and three releases went out
  over it.** The `undici` override was `^8.11.2`; jsdom 29 requires `^7.25.0`, so
  the DOM test added in that commit could not load jsdom at all
  (`MODULE_NOT_FOUND` from `jsdom-dispatcher.js`). Corrected to `^7.29.1`, which is
  the patched release on the 7 line — undici patches per major, so the advisory is
  still addressed.

  Dev-only: `undici` is not in `dependencies` and no published tarball was ever
  affected. Nothing for a consumer to do.

  Two things made it survive three releases. **This repo tracks no lockfile**, so
  CI resolves from scratch and a locally-installed tree that still had the old
  undici passed every time I ran the suite by hand. And nobody read the CI tick:
  0.3.0, 0.4.0 and 0.5.0 were all tagged with `ci.yml` failing on `main`. Verified
  the fix the only way that counts — a fresh resolve from `package.json` alone,
  with npm 11.18.0, exactly as CI does.

- **`CHANGELOG.md` is now in the published tarball.** `files` did not whitelist it, so npm never shipped it — and this package puts breaking changes in MINOR releases and tells you in the README to read the entry before taking one. The instruction existed for the author, who has the file, and not for the consumer, who is the only one being instructed. Nothing for you to do; the file simply arrives from this release on.

### Security

- `source-map-js` is pinned forward to `^1.2.2` via `overrides`. Versions up to
  1.2.1 allow an event-loop denial of service through indexed source-map section
  offsets, and it arrives here transitively through the build toolchain.
  **Nothing for a consumer to do, and no runtime change**: an npm package does
  not ship a lockfile, so this governs builds OF this repo, not anything
  installed FROM it. Recorded rather than left silent because the override it
  sits beside — `shell-quote` `^1.9.0`, added for an earlier advisory — was
  carried with no note of why, and had drifted back inside the vulnerable range
  before anyone looked.

## [0.5.0] - 2026-10-02

### Fixed

- **`JobsClient` now accepts the host's own axios instance, which is what the peer
  dependency was always supposed to buy.**

  ```ts
  new JobsClient({ http: myConfiguredAxios })
  ```

  axios is a **peer** dependency here, and this package's own notes give the
  reason: *"so the host owns the React copy and the HTTP interceptors."* The second
  half was not true. `JobsClient` called `axios.create()` in its constructor, and
  **an `axios.create()` instance does not inherit interceptors registered on the
  default export** — measured, not assumed:

  ```
  axios.interceptors.request.use(fn)
  axios.create().interceptors.request.handlers.length   // 0
  ```

  So a host that registered auth refresh, retries, tracing or error normalisation
  on `axios` had every one of them silently skipped for calls this client made.
  The peer handed over the copy and not the behaviour — and silently, which is the
  part that matters: nothing failed, requests just quietly bypassed the host's
  pipeline.

  A supplied instance is used **untouched**. `baseUrl` and `bearerToken` are then
  yours to set on it, because it is your instance — rewriting its config would take
  back the ownership the option exists to give. There is a test asserting `baseUrl`
  is *not* applied over a host instance.

  It also makes the client **testable without a live server**, by passing an
  instance with a stub adapter. That is how the new tests run, and it is why this
  surfaced: a reference consumer has to exercise the HTTP surface, and mocking a
  module is not the same as proving the client talks to the routes.

  **What you must do: nothing.** Purely additive — omit `http` and the client
  builds the same instance as before (`/api/jobs`, cookie auth, Laravel's XSRF
  header names), which has its own test.

  One of the new tests pins the axios behaviour this exists because of, so if a
  future axios ever made `create()` inherit interceptors, that is noticed there
  rather than someone concluding the option was never needed.

## [0.4.0] - 2026-10-02

### Added

- **`ApplicationList` takes a per-row slot**, so a host can put its own control on
  each row.

  ```tsx
  <ApplicationList
      applications={applications}
      rowActions={(application) => <ResumeLink application={application} />}
  />
  ```

  `ApplicationListProps` was a closed set, and this component is used from **both
  sides** — the employer reviewing applicants and the candidate looking at their
  own. So neither could show a resume download link: the route and its
  authorisation existed and were tested, and the link had nowhere to go. The first
  consumer's only options were to fork the list or render a second parallel list of
  links beside it.

  **A function, not children**, because a list needs the row to decide what to
  render — a download link needs the id of the application it is on, and children
  could only ever render the same thing on every row. There is a test asserting the
  callback receives each row's own application, because getting the last row's for
  every row would look plausible and link everything to one application.

  **Generic rather than a `resume` prop**, for the same reason as `ApplyForm`'s
  slot in 0.3.0: this component cannot know how a host serves a file, and the next
  host-specific control should not need another release.

  Rendered **first** in the action row — a download is a read, and reads belong
  left of the controls that change something. Return `null` for a row with nothing
  and no wrapper is rendered, so a host showing a link on only some rows gets no
  empty box on the rest. Carries a `data-job-board-application-actions` handle.

  **What you must do: nothing.** Purely additive; omitting `rowActions` renders
  exactly as before, which has its own test, as does the empty-list case never
  calling the callback at all.

## [0.3.0] - 2026-10-02

### Added

- **`ApplyForm` takes a slot**, so a host can add its own fields without forking
  the component.

  `ApplyFormProps` was a closed set — `posting`, `onSubmit`, `onCancel`,
  `submitting`, `errors`, `defaults`, `className` — with no children and no file
  field. The first consumer's resume story was blocked on exactly that: there was
  no way to put a resume input on this form at all.

  ```tsx
  <ApplyForm posting={posting} onSubmit={send}>
      <Input type="file" label="Resume" onChange={...} />
  </ApplyForm>
  ```

  **A generic slot rather than a `resume` prop, at the consumer's own suggestion
  and they were right.** `resume_path` is one host's requirement; a slot serves
  every host-specific field without another round trip through us. The backend
  already has a `resume_path` column and API validation with nothing writing to
  it, so a resume-shaped prop would have looked like the answer while still not
  being general.

  **Where it renders is part of the contract**, not styling: INSIDE the `<form>`,
  so host fields take part in submission, native validation and the disabled
  state instead of behaving like a second form; and ABOVE the actions, because a
  field below Submit reads as a footnote and gets missed. It carries a
  `data-job-board-apply-extra` handle, and the wrapper is omitted entirely when
  there are no children so an empty slot is not a stray grid row.

  **The host owns the field's state.** `onSubmit` still receives
  `JobApplicationInput` and nothing else — that is the package's contract and it
  does not move. Merge your own value in your own handler.

  **What you must do: nothing.** Purely additive; a caller passing no children
  renders exactly as before, which has its own test.

### Fixed

- **`AGENTS.md` said "No suite yet"** while two test files and a `test` script
  existed. True when written, never re-checked. A stale "there is nothing here"
  is worse than silence — the next agent either rebuilds the setup or concludes
  tests are not expected. It now says what exists, including that a DOM test needs
  `// @vitest-environment jsdom` because there is no `vitest.config.*` and the
  default environment is `node`.

## 0.2.1 — 2026-08-18

### Fixed

- **Dark mode: cards rendered white with invisible text.** Every surface in the
  package forced `!bg-white` onto a react-fancy `<Card>`, which already renders
  `bg-white dark:bg-zinc-900` itself. In light mode the override was a no-op; in
  dark mode it pinned the card white while the text — correctly using the kit's
  `secondary-*` scale, which flips under `.dark` — turned near-white with it. The
  result was white-on-white on twelve surfaces across `JobBoard`, `JobCard`,
  `JobDetail`, `ApplyForm`, `ApplicationList`, `EmployerJobList` and
  `JobPostingForm`.

  **Nothing to do on upgrade** — the overrides are simply gone and `Card` styles
  itself. Light mode is byte-identical, because `Card`'s own background *is*
  white. If you were relying on the forced white in dark mode, pass your own
  `className`.

  A `dark-mode` test now scans source for colour literals that have no dark
  counterpart, so this cannot come back silently. It deliberately permits
  `text-white` on an element that paints its own non-neutral background
  (`!bg-brand`), since that pairing is correct in both themes.

## 0.2.0 — 2026-08-07

### Changed

- **BREAKING — Node 22 is no longer supported.** `engines.node` moves from `>=22` to `>=22`.

  **What you must do:** on Node 22 or newer, nothing. Note npm only *warns* on an `engines` mismatch while **pnpm fails the install**, so this surfaces differently depending on your package manager. Node 18 is end-of-life and 20 is maintenance-only.

- **BREAKING — React 18 is no longer supported.** `peerDependencies.react` / `react-dom` are now `^19.0.0`.

  **What you must do:** on React 19, nothing. On React 18, stay on the previous release, or upgrade your app to 19 first.

  React 18 support was a claim nothing tested — every build and test in this package ran against 19, so the 18 half of the old range was never executed. An untested compatibility claim is worse than an absent one, because it reads as support.

### Why

These are the kit 0.5 platform floors, applied across every package at once so a consumer never has to resolve a mix. **No API changed, nothing was removed, nothing was renamed** — only what the package requires.

## 0.1.0 — 2026-08-01

**First published release.** Public board, employer posting management and candidate applications — the React surface for `particle-academy/laravel-jobs`. Controlled components, no router and no HTTP client of its own.

### Added

- **CI** — matching the rest of the Fancy kit.
- This changelog. Entries start here rather than being reconstructed after the
  fact: the reasoning behind the earlier commits has already evaporated, and
  inventing it would be worse than admitting the gap.

