---
name: ui-polish-chain
description: Use when the user wants to polish UI for zero layout shift, a native mobile feel and animations, on new screens or an existing app.
---

# UI polish chain

New UI starts with `ui-design`.

Sources: aiforui.dev (build-something-new, existing-app, build-for-mobile, polish, prompts, agents-with-taste), Emil Kowalski's layout shift prompt (https://x.com/emilkowalski/status/2127799873571336547), github.com/emilkowalski/skills (MIT) and emilkowal.ski articles.

Setup once: install Emil Kowalski's skills with `setup-nstack-skills`. An unpinned alternative is `npx skills@latest add emilkowalski/skills`. Replace [UI] with the screen or component. Apply each step's fixes before the next. Stop wherever a step asks for a choice.

## 0. Pick entry
New UI: A0 (optional), A1, A2. Existing app: B1, B2. Both continue with step 1. Unsure which skills fit: `/ask-emil which skills fit [situation]?`

A0. `/ui-research how do the best apps do [UI]? give me one recommendation with exact values`
Pass: one recommendation with measured values from real products.

A1. `/prototype not sure if [UI] should be a modal or a popover, build both and maybe even a third option`
Pass: three different working versions behind a picker. Stop for the pick.

A2. `/emil-design-eng animate the [UI] we just picked`
Pass: says whether it animates and why. No ease-in on UI, no scale(0), UI motion under 300ms except modals, drawers, sheets and toasts, reduced-motion variant.

B1. `/improve-animations remove the animations we don’t need`
Pass: removed, reduced and kept list with reasons. Nothing added.

B2. `/improve-animations audit survey this app and write plans I can hand off`
Pass: ranked plans. Run chosen ones with `/improve-animations execute <plan>`.

## Shared chain

1. `/break-ui test this app`
Pass: dev-only worst-case toggle (empty, one item, huge). Checked at 320px, 375px and 200% zoom. No overflow or clipped actions.

2. Layout shift:
```
Load every page in my app with a slow connection and cache disabled, at mobile and desktop widths.

Record every layout shift: content that jumps when fonts, images, or data arrive, buttons that move right before you click them, text that changes width when a number updates.

Then click through the main flows and check for shifts after interaction too, not just on load. Fix the cause of each one, not the symptom. Reserve space, set dimensions, use tabular numbers, and keep skeletons the same size as the content they stand in for.

Also check that skeletons match the size of the loaded UI in each state, that fallback fonts match the web font metrics, and that full-height sections on mobile use svh instead of dvh or vh.

Record a before and after video of every fix so I can see the jump is gone, and send me a list of what you changed and why.
```
Pass: CLS 0 on Slow 4G, cache disabled, at 390px and 1440px, on load and after interaction.

3. `/mobile-native go through the app and make sure it feels good on a phone. Also make sure small buttons have a 44px hit area.`
Pass: inputs at least 16px, zoom not disabled, hover gated behind (hover: hover) and (pointer: fine), right viewport units, safe areas respected, press feedback on :active. Tested at 375px and on a real phone.

4. Only for drawers, sheets, swipes, drags:
`/pick-ui-library we need a drawer for [UI] on mobile, should we build it or install a library?`
`/gestures build the [UI] drawer with the library we picked, snapping to half and full height. Tapping a filter chip shouldn’t start a drag. Only allow dragging when scrolled to the top, ignore extra fingers and keep the drawer above the keyboard.`
Spring questions: `/apple-design what spring should I use for this drawer`. Expo apps: use `/animate-expo` instead.
Pass: follows the finger 1:1, flick dismisses, can be caught mid-animation, inner controls don't drag. Tested on a real phone.

5. `/improve-animations find where would animation actually help in this app`
Stop for the choice, then `/emil-design-eng build proposals [numbers] from the opportunities report`
Pass: at most 5 to 7 proposals with a purpose each. Only accepted ones built.

5b. Only when several elements move on the same event: `/choreograph coordinate the elements that animate together in [UI]`
Pass: one entrance per container, no stagger on frequent or keyboard UI, no uniform stagger, clickable as soon as visible.

6. `/improve-animations review all the animations in the app`
Pass: Approve. On Block, fix and repeat.

6b. `/improve-animations interrupt every animation that opens, closes or switches in this app`
Pass: closing while opening, opening while closing and toggling five times in a second cause no jump or restart. No click ignored during an animation.

## Dashboard and anti-slop rules
Source: @jedeeai (https://x.com/jedeeai/status/2137436091401802083), drawn from @yasirahmadnoori's "Unslopping a vibecoded dashboard" (https://x.com/yasirahmadnoori/status/2137165745285153208). Use in step 7. For new UI, `ui-design` already covers hierarchy, spacing scale, radii, icons, status color and real content.

- Do not make every button and tag pill-shaped. Keep pills for the few items that need them.
- Do not put all content in equally sized cards. Give the leading region more room.
- Show nested menu levels with indentation.
- Do not default to blue-purple gradients or glow effects.

7. `/emil-design-eng review the app and tell me what you’d change to make it feel more polished. Also check that later tooltips in a group open with no delay and no animation. Also apply the dashboard and anti-slop rules.`
If the app uses Sonner: `/ask-sonner check our toasts`.
Pass: Before, After, Why table, accepted changes applied.

8. `/improve-animations performance check the animations we changed for dropped frames`
Pass: transform and opacity only, no transition: all, no dropped frames with 4x CPU throttling.

9. Final verification:
```
Verify the whole app again. Test this in the browser at different widths, with touch emulation, and on a throttled 3G connection. Fix anything that looks broken or feels off. Save a before and after screenshot for every fix and send me a summary afterwards.

Then re-run the layout shift check on Slow 4G with cache disabled at 390px and 1440px, on load and after the main flows. Re-check the worst-case data toggle at 320px and 375px. Use this app with the keyboard only: tab through every screen, open every menu, modal and form, and submit each one without touching the mouse. List every spot where focus disappears, gets trapped, skips a control, or lands somewhere you can't see. Emulate prefers-reduced-motion: reduce and confirm movement is replaced by gentler fades. Play each animation in slow motion and frame by frame, and record it with 4x CPU throttling to look for dropped frames. Take screenshots at desktop, tablet and phone widths and check radius, spacing, alignment, visual focus, decoration, information density and color on those screenshots. Judge the rendered screens, not the code alone. Give me a pass or fail per check with evidence.
```
Pass: CLS 0, worst-case data holds, keyboard focus works, reduced motion respected, no dropped frames, phone checks confirmed, tablet screenshots checked. On fail, go back to the step that owns the check.

10. `/learn-taste go through this session and pull out everything I corrected`
Pass: rules written to DESIGN.md only after approval.

Habit: review the result again the next day with fresh eyes.

## Recap
```mermaid
flowchart TD
  S0[0 Pick entry] --> A{New UI?}
  S0 --> B{Existing app?}
  A --> A0[A0 /ui-research optional] --> A1[A1 /prototype] --> A2[A2 /emil-design-eng animate]
  B --> B1[B1 remove] --> B2[B2 audit and execute]
  A2 --> S1[1 /break-ui]
  B2 --> S1
  S1 --> S2[2 Layout shift CLS 0] --> S3[3 /mobile-native]
  S3 --> G{Drawer or swipe?}
  G -- yes --> S4[4 /pick-ui-library + /gestures] --> S5
  G -- no --> S5[5 find + build]
  S5 --> C{Elements move together?}
  C -- yes --> S5b[5b /choreograph] --> S6
  C -- no --> S6[6 review]
  S6 -- Block --> S6
  S6 -- Approve --> S6b[6b interrupt] --> S7[7 details] --> S8[8 performance] --> S9[9 Final verification]
  S9 -- fail --> S2
  S9 -- pass --> S10[10 /learn-taste]
```
