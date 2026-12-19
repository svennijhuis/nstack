# ui-audit

Report-only review of how a change looks and how accessible it is. Say `/ui-audit` with a path, a URL, a branch, or a pull request. Run it with `code-audit` when the change touches UI. It never replaces `code-audit`.

This file is for people. The agent reads [SKILL.md](../../../skills/ui-audit/SKILL.md). The numbered rules are in [checks.md](../../../skills/ui-audit/references/checks.md).

## Why

A large agent-written change can pass a code review and still ship a clipped badge, a contrast fail, a missing empty state, or a journey no E2E test covers. `code-audit` reads the code. `ui-audit` opens the UI when it can, and still checks tokens, states, and journeys when it cannot.

## How a run works

1. Scope the path, URL, branch, or pull request. A diff with no UI file returns `Nothing to check`.
2. Write screenshots only to a scratch folder outside the repo. Change no repo file.
3. When Playwright or a browser is available, open each screen at desktop `1440x900` and mobile `390x844`, `375x812`, and `360x640`, after `document.fonts.ready`.
4. When Playwright or a browser is missing, put the live checks under Not checked and still run the static accessibility, design-token, UI-state, and E2E coverage checks.
5. Report findings in the same shape as `code-audit`: Where, What and why, Scenario, Importance (`high`, `medium`, `low`, `question`), and New or Existing.

## What it checks

1. Visual and layout: overlap, clipped text, horizontal overflow, broken images, console errors, 4xx/5xx requests, DOM XSS sinks.
2. Accessibility: axe-core when available, otherwise a WCAG 2.2 AA checklist that cites the criterion.
3. Design tokens and component reuse.
4. Loading, empty, error, and long text.
5. E2E journeys in `docs/e2e-journeys.md` when that file exists, and brittle E2E smells.

The helper [check-ui-browser.mjs](../../../skills/ui-audit/scripts/check-ui-browser.mjs) opens one URL, writes screenshots, and prints JSON. `node skills/ui-audit/scripts/check-ui-browser.mjs --help` prints its usage.

## With the other nstack skills

- `code-audit` covers the code. Run `ui-audit` on the same change when UI files changed or a live UI can be opened.
- `test-design` owns behavior and test situations. `ui-audit` owns how the UI looks, accessibility, tokens, states, and journey cover.
- Wiring `ui-audit` into `code-audit` as an auditor is a separate change. This skill already runs on its own.

## Inspiration

The live layout checks follow the browser test in GoogleCloudPlatform/devrel-demos `agents/repo-walkthrough` (`tests/test_ui_e2e.mjs`): wait for fonts, then check desktop and phone sizes for overlap, overflow, contrast, and unsafe URLs.
