# ui-audit

Report-only review of how a change looks and how accessible it is. Say `/ui-audit` with a path, a URL, a branch, or a pull request. `code-audit` also runs it as auditor H, so a `/code-audit` on a change that touches UI already includes it, in one report.

This file is for people. The agent reads [SKILL.md](../../../skills/ui-audit/SKILL.md). The numbered rules are in [checks.md](../../../skills/ui-audit/references/checks.md).

## Why

A large agent-written change can pass a code review and still ship a clipped badge, a contrast fail, a missing empty state, or a journey no E2E test covers. The other auditors read the code. `ui-audit` opens the UI when it can, and still checks tokens, states, and journeys when it cannot.

## How a run works

1. Scope the path, URL, branch, or pull request. A diff with no UI file returns `Nothing to check`.
2. Write screenshots only to a scratch folder outside the repo. Change no repo file.
3. When Playwright or a browser is available, open each screen at desktop `1440x900` and mobile `390x844`, `375x812`, and `360x640`, after `document.fonts.ready`.
4. When Playwright or a browser is missing, put the live checks under Not checked and still run the static accessibility, design-token, UI-state, and E2E coverage checks.
5. Alone, write its own report: findings, existing problems, screenshots, and what it did not check. Inside `code-audit`, return the findings to that report instead.

## What it checks

1. Visual and layout: overlap, clipped text, horizontal overflow, broken images, console errors, 4xx/5xx requests, DOM XSS sinks.
2. Accessibility: axe-core when available, otherwise a WCAG 2.2 AA checklist that cites the criterion.
3. Design tokens and component reuse.
4. Loading, empty, error, and long text.
5. E2E cover for the journeys in `docs/e2e-journeys.md`, which the `e2e-journeys` skill writes, and brittle E2E smells. No such file: `no journey list` under Not checked, not a finding.

The helper [check-ui-browser.mjs](../../../skills/ui-audit/scripts/check-ui-browser.mjs) opens one URL, writes screenshots and `report.json`, and prints the same JSON. `node skills/ui-audit/scripts/check-ui-browser.mjs --help` prints its usage and exit codes.

## With the other nstack skills

- `code-audit` runs it as auditor H. Its findings merge with the other auditors' findings, as kind `ui`, or `test` for a journey with no E2E test.
- `test-design` owns behavior and test situations. `ui-audit` owns how the UI looks, accessibility, tokens, states, and journey cover.

## Inspiration

The live layout checks follow the browser test in GoogleCloudPlatform/devrel-demos `agents/repo-walkthrough` (`tests/test_ui_e2e.mjs`): wait for fonts, then check desktop and phone sizes for overlap, overflow, contrast, and unsafe URLs.
