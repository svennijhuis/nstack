# Idea: review flow for pull requests

Status: idea. No skill yet. The second flow next to
[build-flow.md](build-flow.md): the build flow writes and cleans up our own
code, this one reads someone else's pull request and writes a report.

## The problem

Many pull requests from other people wait for review. A human reading every
diff line by line does not scale, and one agent reviewing everything in one
context mixes up its findings. Agent packs with many subagents worked, but
were too much to set up and keep up to date.

## The idea

One skill, `review-pr`. It starts its own subagents, one per axis, each in a
fresh context and read-only. It merges what they find into one report. It
never posts to GitHub: the human decides what to post.

## The flow

1. **Pin the diff.** A PR number or branch, then `git diff <base>...HEAD`.
   The PR description and the linked issue are the spec.
2. **Triage.** Look at what the diff touches and start only the axes that
   apply. No state axis on a CSS fix.
3. **Run the axes in parallel**, each a subagent with a fresh context. Each
   report stays under 400 words, so merging fits in one context.
4. **Verify.** One more fresh subagent tries to refute every blocker. A false
   alarm on someone else's PR costs trust.
5. **Report.** One file, `.reviews/pr-<number>.md`, grouped per axis.

## The axes

| Axis | Question | Uses | Starts when |
| --- | --- | --- | --- |
| Spec | Does the PR do what the issue asks? Anything missing, anything extra? | Matt's `code-review` (its spec axis) | Always |
| Clean code | Do the changes follow our principles and standards? | Every installed `principle-*` skill, the decided files under `docs/align/` (do not run `/align-code`), Matt's code smell baseline | Always |
| Architecture | Is this a good pattern for the long term? | Matt's `codebase-design`, the repo's ADRs and glossary, pstack `blast-radius` (read, not invoked) | The diff changes an interface, adds a module, or crosses modules |
| State | Can the behavior reach a bad state? | The project-local skill that pstack `create-formal-verification-skill` left for that area | The diff touches states, async work, retries, or concurrency |
| Security | Is anything exposed? | Exposure issues the clean-code axis did not already report. It does not run `principle-security` or `principle-boundary-discipline` again | The diff touches input, auth, secrets, queries, or logs |
| Tests | Is the change proven? | The repo's `verify-<app>` skill from pstack `create-verification-skill`. It does not run `principle-test-behavior-not-implementation` again: that finding is already in clean code | The diff changes behavior |

### Clean code in report mode

The same principles as the `clean-code` skill in the build flow, written
once and used in both flows. In `clean-code` they fix and commit. In
`review-pr` the subagent only reports. nstack principles can be called.
pstack principles set `disable-model-invocation: true` and have no report
mode, so the subagent reads their SKILL.md and follows it. It does not
invoke them.

`comment-root-cause`, our no-comments rule, runs here too, on the comments in
the PR. It reports which comments should go and which shortcut sits behind
one. It does not delete them: the subagent is read-only.

### Architecture

The code works, but is it a good pattern for the long term? Matt's
`codebase-design` gives the words: deep modules, seams, leverage, locality.
It has no `disable-model-invocation` flag, so a subagent can call it. The
subagent checks:

- **Depth.** Does an interface grow faster than the behavior behind it? Then
  a module got shallower.
- **Seams.** Is a new seam in the right place, and does it have a reason?
- **Locality.** Does one logical change spread over many files? Then
  knowledge leaks out of its module.
- **One way.** Does the PR add a second way to do something the repo already
  does one way?
- **Decisions.** Does the PR go against an ADR or the glossary
  (`setup-agents-md`)?
- **Reach.** What does this change break outside the diff? Read pstack
  `blast-radius` and follow it; it sets `disable-model-invocation: true`, so
  do not invoke it. It proves breakage by running code, and does not stop at
  a list of callers.

### Architecture pass: the step a coworker may have skipped

In our own build flow, `improve-codebase-architecture` runs before any code
(00 Foundation). A coworker may skip that step. So `review-pr` runs it too,
after the fact, on the PR.

- **Scoped to the PR.** Without a named area the skill looks at paths that
  change often. Here the area is the files the PR touches and their direct
  neighbors.
- **No grilling.** The skill normally stops and grills the human on one
  candidate. In `review-pr` the subagent stops at the cards. The grilling
  happens later, by hand, if a card is worth it.
- **Read as a file.** The skill carries `disable-model-invocation: true`, so
  the subagent reads its `SKILL.md` and `HTML-REPORT.md` by path and follows
  the scan steps.
- **Strength decides severity.** Each card has a badge: Strong, Worth
  exploring, or Speculative. Strong becomes a **should** in the report. The
  others go in an appendix, so they do not drown the real findings.
- **Missed-step check.** The PR adds a module, a new interface, or a second
  pattern, and no spec, ADR, or PR text explains the choice: the report says
  the architecture step looks skipped, and links the cards.
- **The HTML report** goes next to the markdown report. It loads Tailwind and
  Mermaid from CDNs, so it needs network access to render.

A card is not a reason to block the PR. It is a proposal: fix it now, or turn
it into a ticket for later.

Run the full skill by hand on the whole codebase now and then, as Matt
suggests for routine upkeep.

### State

pstack's `statechart` only runs by hand. `create-formal-verification-skill`
also runs by hand, but once: it leaves a project-local skill with no fixed
name and no `disable-model-invocation` flag. Find it the way
`maintain-formal-verification-skill` does: a project skill that runs a model
checker, prover, or verifier against named code. Any subagent can run it.

- The PR touches code that skill covers: run it. A failure is a blocker in
  the report, with the path that breaks.
- No such skill for that area: the subagent only reasons, and the report
  says the area has no formal check yet.
- `maintain-formal-verification-skill` keeps those skills in line with the
  code. Run it by hand after big merges.

Such a skill belongs to one repo. In repos without one, the state axis only
reasons.

## The report

```markdown
# Review: PR #123, <title>

Spec: 1 blocker · Clean code: 3 should, 4 nit · Architecture: 1 should ·
State: no formal check for this area · Security: nothing found · Tests: 1 should

## Spec
- **blocker** `src/cart.ts:42`: refunds are not handled, the issue asks for
  them. Proposal: …

## Clean code
…
```

- Per finding: severity (blocker, should, nit), `file:line`, what is wrong,
  why, a proposal.
- Per axis, never ranked across axes, as in Matt's `code-review`. One axis
  must not hide another.
- On request, the skill also writes draft review comments. It never posts.

## Without subagents

Copilot only starts subagents when they are turned on (see
[build-flow.md](build-flow.md#fresh-context-with-or-without-subagents)).
Without them, `review-pr` runs the axes one after another in the same
session. Less clean, but it works.

## Step by step

| Step | What | Done when |
| --- | --- | --- |
| 1 | Run Matt's `code-review` by hand on five PRs from others. | Notes on what it missed that matters to us. |
| 2 | Write `review-pr` with only spec and clean code, plus the report. | Five PRs reviewed. The report was used to post a review. |
| 3 | Add the verify step against false alarms. | Fewer findings that turn out wrong. |
| 4 | Add architecture with `codebase-design`, the ADRs and `blast-radius`. | It found a real long-term problem, or proved too noisy. |
| 5 | Add security and tests. | Each found something real on at least one PR. |
| 6 | Add state, in one repo that already has a formal verification skill. | It ran on a PR that touched the verified area. |

## Open questions

- Should `review-pr` also review our own PRs before the human review in the
  build flow, so both flows share one review step?
