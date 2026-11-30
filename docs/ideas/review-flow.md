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
| Clean code | Do the changes follow our principles and standards? | Every installed `principle-*` skill in report mode, `align-code` standards, Matt's code smell baseline | Always |
| Architecture | Is this a good pattern for the long term? | Matt's `codebase-design`, the repo's ADRs and glossary, pstack `blast-radius` | The diff changes an interface, adds a module, or crosses modules |
| State | Can the behavior reach a bad state? | The repo's `verify-*` skills from pstack `create-formal-verification-skill` | The diff touches states, async work, retries, or concurrency |
| Security | Is anything exposed? | `principle-security`, `principle-boundary-discipline` | The diff touches input, auth, secrets, queries, or logs |
| Tests | Is the change proven? | `principle-test-behavior-not-implementation`, the repo's `verify-<app>` skill from pstack `create-verification-skill` | The diff changes behavior |

### Clean code in report mode

The same principles as the `clean-code` skill in the build flow, so they are
written once and used in both flows. In `clean-code` they fix and commit. In
`review-pr` they only report.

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
- **Reach.** Who else is affected? pstack `blast-radius` lists the callers.

Matt's `improve-codebase-architecture` scans the whole codebase and grills
the human. That is too much per PR. Run it by hand now and then, not in
`review-pr`.

### State

pstack's `statechart` only runs by hand. `create-formal-verification-skill`
also runs by hand, but once: it leaves a project-local skill such as
`verify-checkout-retries` that names its area and has no manual flag. Any
subagent can run it.

- The PR touches code a `verify-*` skill covers: run it. A failure is a
  blocker in the report, with the path that breaks.
- No `verify-*` skill for that area: the subagent only reasons, and the
  report says the area has no formal check yet.
- `maintain-formal-verification-skill` keeps those skills in line with the
  code. Run it by hand after big merges.

A `verify-*` skill belongs to one repo. In repos without one, the state axis
only reasons.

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
| 6 | Add state, in one repo with a `verify-*` skill. | It ran on a PR that touched the verified area. |

## Open questions

- Where does the report go: `.reviews/` in the repo, ignored by git, or a
  folder outside it?
- Should `review-pr` also review our own PRs before the human review in the
  build flow, so both flows share one review step?
