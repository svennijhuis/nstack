---
name: ui-audit
description: Use only when the user types /ui-audit, asks to audit the UI of a path, URL, branch, or pull request, or a review such as code-audit covers a change that touches UI files or a live UI can be opened. Not while you write code. Report only. Runs alongside code-audit and never replaces it. Checks layout, accessibility, design tokens, UI states, and E2E journey coverage, writes screenshots only to a scratch folder, and changes no repo file.
---

You check how a change looks, how accessible it is, and whether its UI states and journeys are covered. `code-audit` covers the code. This skill covers the browser, layout, accessibility, design tokens, UI states, and E2E journey coverage. Run it with `code-audit` when a change touches UI. Never run it instead of `code-audit`. Change nothing.

## Words

Each word below has this one meaning only.

- **UI file:** a component, template, stylesheet, UI route, or UI asset (image, icon, font, SVG). Examples: `.tsx`, `.jsx`, `.vue`, `.svelte`, `.html`, `.css`, `.scss`, a page or layout route, files under `public/` or `assets/` that the UI loads.
- **Nothing to check:** the diff touches no UI file. You did look. This is not Not checked.
- **Not checked:** a rule, screen, or live browser check you could not run, with the reason.
- **Scratch folder:** a new folder outside the repo. Screenshots and script output go only there.
- **Screen:** a URL or route a person can open that the scope names or that a changed UI file renders.

## Rules that outrank the rest

**Report only.** Write no code, no tests, no docs, and fix nothing. Write only screenshots and script output to the scratch folder. Never edit a repo file. Never commit the scratch folder.

**Alongside `code-audit`.** When a review of a change is `code-audit`, or the user asked to audit a change, run this skill on the same change after or beside `code-audit`. Do not skip `code-audit`. Do not fold these findings into a `code-audit` report unless the person asked for one combined report. Two reports, or one report with two clearly named parts, both keep every finding.

**Same Finding format as `code-audit`.** Each finding uses [Finding](#finding).

**New or existing.** Every finding says whether the change brings it. **New:** the change adds the problem, or copies or builds on UI that has it. **Existing:** the problem was already there, the change does not add it, and it looks and behaves the same before and after the change. Do not drop an existing problem your check found because the change did not cause it.

**No nested fan-out.** Start no session and no subagent. Do the checks yourself.

## Scope

The target is what the person names: a path, a URL, a branch, a commit range, or a pull request (read it with `gh`). Named nothing: the current branch against its merge base with the default branch, plus uncommitted work.

| Named | Scope |
| --- | --- |
| a path | the UI files and screens under that path |
| a URL | that URL, and the UI files that render it when you can find them |
| a branch, range, or pull request | the changed UI files, and the screens those files render |
| nothing | the current change, as above |

A URL with no repo still runs the live checks of groups 1 and 2. Groups 3, 4, and 5 then run on the UI files you can read. A file you cannot read goes under Not checked.

When the scope is a diff and no changed file is a UI file: return only the line `Nothing to check: no UI file changed` and stop. A path or URL the person named is never Nothing to check.

## Steps

1. **Scope.** List the UI files and the screens. A URL the person named is a screen. Otherwise a screen is a route a UI file in scope defines, or a route those files link to, joined to the base URL from step 3. A UI file whose screen you cannot name: put its live checks under Not checked, with the reason; static checks still run. Nothing to check: stop as [Scope](#scope) says.
2. **Scratch folder.** `OUT=$(mktemp -d)`. Note its absolute path. Every later write goes there.
3. **Open the UI when you can.** A URL the person named: use it. Otherwise read the start command from `AGENTS.md`, then from `package.json` scripts (`dev`, `start`, `preview`). Start the server only when it is not already running. Note the base URL. Then join each route from step 1 to this base URL. No start command, or the server fails: live browser checks go under Not checked, with the reason. Static checks still run.
4. **Live browser checks** of [checks.md](references/checks.md) groups 1 and 2, when a browser is available:
   - Prefer the harness browser tools when they can open the URL, set a viewport, wait, screenshot, and read the console and the network. Write each screen's screenshots under `$OUT/<screen-slug>/`.
   - Else run the helper, with this skill's real path:

     ```sh
     node <skill-folder>/scripts/check-ui-browser.mjs --url "<url>" --out "$OUT/<screen-slug>"
     ```

     Repeat for each screen, with a new `<screen-slug>` folder each time. Make the slug from the screen path: `/` is `home`, `/settings/profile` is `settings-profile`. The script waits for `document.fonts.ready`, checks viewports `1440x900`, `390x844`, `375x812`, and `360x640`, and writes screenshots and `report.json` under `$OUT/<screen-slug>`.
   - After each helper run, read `$OUT/<screen-slug>/report.json`. Each `horizontalOverflow`, `brokenImages`, `consoleErrors`, `failedRequests`, `overlaps`, `clippedText`, and `unsafeUrls` entry is evidence for [checks.md](references/checks.md) rules 1.3-1.9. Apply those rules, including the rule 1.4 truncation exception, and write findings. Do not paste the JSON as the report.
   - Playwright or a browser missing, or the script exits 2: put the live checks of groups 1 and 2 under Not checked, with the script's message. Do not stop. Run the static checks.
   - The script exits 1 because the page failed to open: put that screen under Not checked, with the error, and continue with the other screens and the static checks.
   - The script exits 1 for a usage error or an `--out` inside the repo: fix the command or the folder and retry.
   - After `document.fonts.ready`, also check `375x812` and `360x640` when the helper or the harness did not. Look at each screenshot for overlap and clipped text the script can miss.
5. **Static checks** of groups 1 (DOM XSS sinks in source), 2 (when axe-core did not run), 3, 4, and 5, on every UI file in scope. Read [checks.md](references/checks.md) and apply every numbered rule.
6. **axe-core.** When the live page is open and `axe-core` can run (a harness inject, or `axe-core` already in the repo), run it at each viewport of group 1. Each violation is a finding that cites the WCAG criterion axe names. axe-core missing: apply the WCAG 2.2 AA checklist in group 2.
7. **Report** by [Report](#report). Name the scratch folder path so a person can open the screenshots. Do not paste image bytes into the report.

## Finding

Each finding has:

- **Where:** `file:line` or `file:line-line`, the file and the symbol, or the screen URL and the viewport.
- **What and why:** the problem, and the rule it breaks: this skill and its rule number in [checks.md](references/checks.md), and for an accessibility finding the exact WCAG criterion.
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

Never return empty output. The finished report is [Report](#report), not this list alone.

## Report

One line on the scope. Nothing to check already stopped in [Scope](#scope). Otherwise these chapters, in this order:

1. **Findings.** The `new` rows only. None: write `none`. Otherwise list `high` first, then `medium`, `low`, `question`. Each finding uses [Finding](#finding).
2. **Existing problems.** The `existing` rows, same order. None: write `none`.
3. **Screenshots.** The scratch folder path, and one line per screenshot file under each `$OUT/<screen-slug>/`. Live checks did not run: write `none`, and put the reason under Not checked.
4. **Not checked.** Every rule, screen, or live check you could not run, with the reason. Playwright or a browser was missing: say so here, and confirm that groups 3, 4, 5, the static part of group 1, and the WCAG checklist of group 2 still ran. None: write `none`.
