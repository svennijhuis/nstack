# Checks

Apply every numbered rule to the UI files and screens in scope. A live rule you cannot run goes under Not checked. A static rule still runs.

## 1. Visual and layout

1.1 **Viewports.** Open each screen in scope at desktop `1440x900` and mobile `390x844`, `375x812`, and `360x640`. A screen you cannot open goes under Not checked.

1.2 **Fonts ready.** Wait for `document.fonts.ready` before you measure overflow, clip, or overlap, so a fallback font does not fake an overflow.

1.3 **No overlapping elements.** Two visible elements that are not ancestor and descendant must not cover each other so that text, a control, or a badge cannot be read or used. Sticky headers, dialogs, and toasts count when they hide content with no way to dismiss or scroll.

1.4 **No clipped text or badges.** Text, a label, or a badge must not be cut off by `overflow: hidden` or `clip`, by a fixed height, or by a sibling. Truncation with an accessible full name (a title, or visually hidden text) is not a finding. Truncation with no full name is.

1.5 **No horizontal overflow.** `document.documentElement.scrollWidth` must be `<=` `document.documentElement.clientWidth` at each viewport. A wide table or code block may scroll inside its own box. The page itself must not.

1.6 **No broken images.** Every `img` that finished loading must have `naturalWidth` greater than 0. A missing `src`, a 4xx/5xx image, or a broken CSS background that leaves an empty hole is a finding.

1.7 **No console errors.** A `console.error`, an uncaught page error, or a failed script load on a screen in scope is a finding. A warning is a finding only when it shows a real UI fault.

1.8 **No 4xx/5xx network errors.** A request the screen makes for a document, script, stylesheet, font, image, or API the UI needs, that returns 4xx or 5xx or fails, is a finding. A request the person did not trigger, to a URL the change does not own, is `question` unless the screen depends on it.

1.9 **No DOM XSS sinks.** Report a `javascript:` URL, a protocol-relative URL (`//host/...`) used as a link or script `src` the page will follow, and an `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write` that writes unsanitized input into the DOM. Cite the file and line. A live page that already has such a URL in an `href` or `src` is the same finding.

## 2. Accessibility

2.1 **axe-core when available.** axe-core is available when the harness can inject it or the repo already has `axe-core`. Run it on each open screen at each viewport of rule 1.1. Each violation is a finding. Copy the WCAG criterion axe names (for example `1.4.3 Contrast (Minimum)`). Do not drop a violation because it looks cosmetic.

2.2 **WCAG 2.2 AA checklist when axe-core is missing.** Check each item below on the screens and UI files in scope. Each finding cites the exact WCAG criterion.

| Criterion | Check |
| --- | --- |
| 1.1.1 Non-text Content | Every informative image, icon, and SVG has a text alternative. Decorative images have empty `alt` or are hidden from assistive tech. |
| 1.3.1 Info and Relationships | Headings, lists, tables, labels, and landmarks (`header`, `nav`, `main`, `footer`) match the visual structure. |
| 1.3.2 Meaningful Sequence | Reading order in the DOM matches the visual order. |
| 1.4.1 Use of Color | Color is not the only way to show a state, an error, or a required field. |
| 1.4.3 Contrast (Minimum) | Text contrast is at least 4.5:1, or 3:1 for large text. |
| 1.4.4 Resize Text | Text can grow to 200% without loss of content or function. |
| 1.4.10 Reflow | At 320 CSS px wide, content reflows with no two-dimensional scroll, except maps, diagrams, and tables that need it. |
| 1.4.11 Non-text Contrast | UI controls and focus indicators have at least 3:1 contrast against adjacent colors. |
| 1.4.12 Text Spacing | Content still works when line height, letter spacing, and word spacing grow. |
| 2.1.1 Keyboard | Every control works with the keyboard. No mouse-only handler. |
| 2.1.2 No Keyboard Trap | Focus can leave every widget with the keyboard. |
| 2.4.1 Bypass Blocks | A skip link or landmark lets a keyboard user skip repeated blocks. |
| 2.4.2 Page Titled | Each screen has a title that names its topic. |
| 2.4.3 Focus Order | Tab order follows the visual and reading order. |
| 2.4.4 Link Purpose | Link text, or its accessible name, says where the link goes. |
| 2.4.6 Headings and Labels | Headings and labels describe the topic or the field. |
| 2.4.7 Focus Visible | Keyboard focus is visible on every control. |
| 2.4.11 Focus Not Obscured (Minimum) | Focus is not fully hidden by a sticky header, footer, or overlay. |
| 2.5.3 Label in Name | The accessible name of a control contains its visible label. |
| 2.5.8 Target Size (Minimum) | Pointer targets are at least 24 by 24 CSS px, or have the spacing WCAG allows. |
| 3.2.1 On Focus | Focus alone does not change context. |
| 3.2.2 On Input | Changing a control does not change context unless the UI says so first. |
| 3.3.1 Error Identification | An input error is named in text, not by color alone. |
| 3.3.2 Labels or Instructions | Every field has a visible label or instruction. |
| 4.1.2 Name, Role, Value | Every control has an accessible name, a role, and a value or state that assistive tech can read. |
| 4.1.3 Status Messages | Loading, success, and error status is announced without taking focus. |

2.3 **Cite the criterion.** An accessibility finding with no WCAG criterion is incomplete. Add the criterion, or mark the finding `question`.

2.4 **Keyboard, focus, names.** Rules 2.1 and 2.2 always include contrast, keyboard navigation, visible focus, and accessible names and labels, even when the rest of the checklist is thin.

## 3. Design tokens and component reuse

3.1 **Tokens.** When the repo has design tokens (CSS variables, a theme file, a token JSON, or a documented scale), a changed UI file that hardcodes a color, spacing, radius, shadow, or type size that a token already names is a finding. Name the token it should use. No tokens in the repo: this rule is not a finding. Say so under Not checked only when you could not tell whether tokens exist.

3.2 **Reuse.** A new hand-styled button, input, dialog, badge, or layout primitive, where the repo already has a component that does the same job, is a finding. Name the existing component and its file.

3.3 **One scale.** A changed file that mixes two spacing or type scales, when the repo already picked one, is a finding.

## 4. UI states

For each changed component or screen that loads data, lists items, or shows a result, check these four states. A state the UI cannot reach (a static page with no load) is not a finding.

4.1 **Loading.** While data is in flight, the UI shows a loading state a person can see, and does not flash an empty or error state first.

4.2 **Empty.** Zero items, or a search with no hits, shows an empty state with a next step, not a blank region.

4.3 **Error.** A failed load or a failed submit shows an error a person can read, and a way to retry or go back when the rest of the UI has one.

4.4 **Long and overflowing text.** A long name, a long translation, or unbroken text does not break the layout of rules 1.3, 1.4, and 1.5. Check with a long string when you can open the screen. Static only: read the component for missing wrap, truncate, or min-width rules.

## 5. E2E journey coverage

5.1 **Journey list.** The journey list is `docs/e2e-journeys.md`, which the `e2e-journeys` skill writes: a table with one row per journey, an id (`J-1`, `J-2`, ...), a start, steps, and an observable result. No such file: put `no journey list` under Not checked, skip this rule, and report no finding for it. Do not invent journeys. Otherwise each journey the change touches, because its start, a step, or its result uses a screen, route, or control in scope, needs an E2E test that checks its observable result. `e2e-journeys` starts that test's name with the journey id. A touched journey with no such test is a finding.

5.2 **Flaky and brittle smells.** Report an E2E test the change adds or edits, or a test that covers a touched journey, when it has one of these:

- a fixed sleep or `waitForTimeout` instead of a wait for a state;
- a selector tied to layout, `nth-child`, a generated class, or a pixel position;
- a dependency on test order, leftover data, or the clock;
- an assertion that only checks that something rendered, not the journey outcome;
- a shared account or record that another test also writes.

5.3 **Boundary.** How a journey behaves on screen stays with `test-design` when that skill is in the review. This group reports missing journey cover and brittle E2E smells. It does not rewrite tests.
