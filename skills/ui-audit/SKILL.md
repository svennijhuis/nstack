---
name: ui-audit
description: Use only when the user types /ui-audit, or asks to audit the UI of a path, URL, branch, or pull request. code-audit runs it as auditor H. Not while you write code. Report only. Checks layout, accessibility, design tokens, UI states, and E2E journey coverage, writes screenshots only to a scratch folder, and changes no repo file.
---

You check how a change looks, how accessible it is, and whether its UI states and journeys are covered. Change nothing.

## Words

Each word below has this one meaning only.

- **UI file:** a component, template, stylesheet, UI route, or UI asset (image, icon, font, SVG). Examples: `.tsx`, `.jsx`, `.vue`, `.svelte`, `.html`, `.css`, `.scss`, a page or layout route, files under `public/` or `assets/` that the UI loads.
- **Screen:** a URL a person can open. A URL the person named is a screen. Otherwise a screen is a route that a UI file in scope defines or links to, or a route that renders a UI file in scope, joined to the base URL of step 3.
- **Nothing to check:** the scope is a diff and it touches no UI file. You did look. This is not Not checked.
- **Not checked:** a rule, screen, or live browser check you could not run, with the reason.
- **Scratch folder:** a new folder outside the repo. Screenshots and script output go only there.

## Rules that outrank the rest

**Report only.** Write no code, no tests, no docs, and fix nothing. Write only screenshots and script output to the scratch folder. Never edit a repo file. Never commit the scratch folder.

**Alone or inside `code-audit`.** Alone, you write the report of [Report](#report). Inside `code-audit`, as auditor H, you use that auditor's scratch folder, skip [Report](#report), and return what auditor H in `code-audit`'s `references/auditors.md` asks: findings in `code-audit`'s Finding format, merged into its one report.

**New or existing.** Every finding says whether the change brings it. **New:** the change adds the problem, or copies or builds on UI that has it. **Existing:** the problem was already there, the change does not add it, and it looks and behaves the same before and after the change. Do not drop an existing problem your check found because the change did not cause it.

**No nested fan-out.** Start no session and no subagent. Do the checks yourself.

## Scope

The target is what the person names: a path, a URL, a branch, a commit range, or a pull request (read it with `gh`). Named nothing: the current branch against its merge base with the default branch, plus uncommitted work. Inside `code-audit`, the target is the change in the brief.

| Named | UI files in scope |
| --- | --- |
| a path | the UI files under that path |
| a URL | the UI files that render it, when you can find them |
| a branch, range, pull request, or nothing | the changed UI files |

A URL with no repo still runs the live checks of groups 1 and 2. A UI file you cannot read goes under Not checked.

The scope is a diff and no changed file is a UI file: return only `Nothing to check: no UI file changed` and stop. Inside `code-audit`, return the line auditor H asks instead. A path or URL the person named is never Nothing to check.

## Steps

1. **Scope.** List the UI files in scope and their screens. A UI file whose screen you cannot name: put its live checks under Not checked, with the reason. Its static checks still run.
2. **Scratch folder.** Alone: `OUT=$(mktemp -d)`. Inside `code-audit`: `OUT` is the auditor's scratch folder. Note its absolute path. Every later write goes there.
3. **Open the UI when you can.** A URL the person named: use it. Otherwise read the start command from `AGENTS.md`, then from `package.json` scripts (`dev`, `start`, `preview`). Start the server only when it is not already running. Note the base URL, and join each route from step 1 to it. No start command, or the server fails: live checks go under Not checked, with the reason.
4. **Live checks** of [checks.md](references/checks.md) groups 1 and 2 on each screen:
   - Prefer the harness browser tools when they can open the URL, set a viewport, wait, screenshot, and read the console and the network. Write each screen's screenshots under `$OUT/<screen-slug>/`. Make the slug from the screen path: `/` is `home`, `/settings/profile` is `settings-profile`.
   - Else run the helper once per screen, with this skill's real path and a new slug folder each time:

     ```sh
     node <skill-folder>/scripts/check-ui-browser.mjs --url "<url>" --out "$OUT/<screen-slug>"
     ```

     It covers rules 1.1 and 1.2, and writes one screenshot per viewport and `report.json` to that folder.

     | Exit | Do |
     | --- | --- |
     | `0` | Read `$OUT/<screen-slug>/report.json`. Each entry in `overlaps`, `clippedText`, `horizontalOverflow`, `brokenImages`, `consoleErrors`, `failedRequests`, and `unsafeUrls` is evidence for rules 1.3 to 1.9, in that order. Apply those rules, with their exceptions, and write findings. Do not paste the JSON. |
     | `1` | A usage error or an `--out` inside a repo: fix the command and run it once more. Any other exit 1, or a second one: put that screen under Not checked, with the script's message, and go on with the next screen. |
     | `2` | No Playwright or no browser: put the live checks of groups 1 and 2 under Not checked, with the script's message, and go to step 5. |
     | `3` | The page did not open: put that screen under Not checked, with the error, and go on with the next screen. |

   - Look at each screenshot for overlap and clipped text the script can miss.
   - Run axe-core by rule 2.1 when it can run.
5. **Static checks** of [checks.md](references/checks.md) on every UI file in scope: the source part of rule 1.9, group 2 where axe-core did not run, and groups 3, 4, and 5.
6. **Report** by [Report](#report), or inside `code-audit` return what auditor H asks.

## Finding

Each finding has:

- **Where:** `file:line` or `file:line-line`, the file and the symbol, or the screen URL and the viewport.
- **What and why:** the problem, and the rule it breaks: its rule number in [checks.md](references/checks.md), and for an accessibility finding the exact WCAG criterion.
- **Scenario:** the viewport, the input, or the state in which a person hits the problem.
- **Importance**, highest first:

  | Importance | When |
  | --- | --- |
  | `high` | A person cannot read, reach, or use the UI; a control has no accessible name; contrast fails WCAG AA; a DOM XSS sink; a broken image or a 4xx/5xx on a required request; horizontal overflow that hides content |
  | `medium` | Breaks a rule and makes the next UI change harder: a hardcoded token, a missing UI state, a journey with no E2E cover, a brittle E2E smell |
  | `low` | Breaks a rule with a local effect |
  | `question` | Not proven: a person must check it |

- **Origin:** `new` or `existing`, by [New or existing](#rules-that-outrank-the-rest).
- **Check:** the rule that found it, such as `ui-audit` rule 1.5.

One problem is one finding: a failed request and the console error it causes are one finding.

## Report

One line on the scope. Then these chapters, in this order:

1. **Findings.** The `new` findings, `high` first, then `medium`, `low`, `question`. None: write `none`.
2. **Existing problems.** The `existing` findings, in the same order. None: write `none`.
3. **Screenshots.** The scratch folder path, and one line per screenshot under each `$OUT/<screen-slug>/`. No live check ran: write `none`. Never paste image bytes.
4. **Not checked.** Every rule, screen, or live check you could not run, with the reason. None: write `none`.
