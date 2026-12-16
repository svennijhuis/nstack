# Saved plan and screen scenarios

The situation list is the logical test design. It is what shows the coverage. A code test and a screen run are physical. They add no situations. TMAP keeps the list so the same cases can be run again, in the same order. A screen uses that same list. It does not get a new technique.

Layout, fonts, positions, and usability stay out. The skill already says so. TMAP leaves the appearance group out for the same reason.

## When a screen is in scope

A situation is on a screen when a person can cause it there and see the result. Mark UI `yes` for that situation. Mark Code `yes` when the behavior has a code seam. UI `yes` does not set Code to `no`. The code tests in the Flow still get written. The screen run is added after those tests are green.

A screen situation uses the use case shape, with the same id:

- who acts
- the start state (precondition)
- the action on the screen (trigger)
- the visible result (postcondition)

The scenario checks that function. It does not check the order of screens, or how the screen looks.

A state of a screen or a menu uses the state group. A path through a flow uses paths. A value typed into a field (type, length, mandatory, domain, valid or invalid) uses data: that is the syntactic check of the field, not a layout check. The id comes from that reference file.

## File

Write `docs/test-design/<name>.md` in the repo under test. Before choosing a name, read `docs/test-design/*.md` and reuse the one file whose Basis quote is this behavior. If one file's quote is this behavior with only wording changed, reuse that file and update the quote. If none match, `<name>` is the kebab-case of the behavior name. If that path exists with a different Basis, stop and ask. One file per behavior.

```markdown
# <name>

## Basis

<quote>

## Intensity

<light | average | thorough>

## Technique

<group>

## Situations

| Id | Situation | Expected | Code | UI | Screen | Run |
| --- | --- | --- | --- | --- | --- | --- |
| T-1 | open, pay | paid | yes | yes | customer; start open; press Pay; status reads paid | |
```

`not possible` has Code `no` and UI `no`. Screen is empty when UI is `no`. Run stays empty until a writing session runs that row. Then it is `pass` or `fail`.

## Next time

Read the file the Basis search found before designing again.

A small change is one field, one transition, or the wording of a result that already has an id. Update only the rows whose situation or expected result that change touches. Leave every other row, including its id. Add a new id only for a new situation. Do not renumber a row you leave.

Then:

- Code: red then green only for a Code `yes` row that changed, or a Code `yes` row with no test yet. Leave Code `no`. Do not delete or skip a code test that already covers an unchanged row.
- Screen: in a writing session, on a later run select only UI rows whose situation or expected result changed, unless the user asks to run the screen again, in which case select every UI row. Run the selected rows in id order.

## Run the screen

Drive the screen the way a person does: open it, click, type, and read what it shows.

1. **Open it.** Use what the repo has for this: a playground, a component story (Storybook, Ladle), or the dev server, started with the repo's own script (`package.json`, README). Prefer the playground or story that shows this component alone: it reaches the start state fastest.
2. **Drive it.** Use the repo's UI test tool when it has one (Playwright, Cypress), else the browser tool this session has. Find each element by its role, label or visible text, as a person sees it.
3. **Each selected row, in id order.** Reach the start state, do the action, read the visible result, and compare it with Expected. Record `pass` or `fail` on that row; only selected rows get a Run value. Keep a screenshot of each fail and name it in the summary. When the repo keeps UI tests (a Playwright or Cypress folder), also write the row there as one test named by its id. Make that UI test fail once, then restore the behavior, before recording pass.
4. **Stop** the server you started.

A selected UI id with no run is a missing scenario. When nothing can open or drive the screen (no playground, no dev server, no browser tool), Run stays empty and the summary names each UI id that did not run and why.

A review does not run the screen and does not run mutants. It reports each Code `yes` id with no code test, and each UI `yes` id with no recorded run.
