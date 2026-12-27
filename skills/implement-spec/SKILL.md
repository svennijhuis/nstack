---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code, one implement subagent per ticket."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed. A ticket is ready when every ticket that blocks it is merged into the integration branch: don't wait for the tracker to close them, that happens in step 9.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

Keep a **notes directory** outside the repo, accessible by all subagents: `test-plan.md`, research notes, `reports/<ticket>.md`, `code-review.md`, and `log.md`. Append every action you take, and why, to `log.md` as you go.

## Steps

1. Read the spec and tickets to understand the task graph. Build only the tickets `/to-tickets` made. `/wayfinder`'s decision tickets (a `Type:` line or a `wayfinder:` label), even in the same folder and resolved or not, stay out of the plan, the frontier, the PR's closing lines and step 9. For each ticket, find the files it will touch: tickets name none, so read the code. Two tickets **conflict** when they touch the same file, or the same schema, migration or config.

2. Plan in one message to the user. First the run order: each ticket's files, which tickets run in parallel, and which wait for which and why (a blocker, or a conflict on a named file, schema, migration or config). Then the tests: the `test-design` Flow step 1 for every ticket, with the spec's seams and the ticket's acceptance criteria as the basis, and the situations listed one by one. Save the confirmed plan, with each ticket's files and conflicts, to `test-plan.md`. This is not `test-design`'s own saved plan: implementers still save that in `docs/test-design/` when its rules say so.

3. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. It saves its markdown notes in the notes directory. This lets **implementer subagents** focus on implementation rather than exploration.

4. Create the integration branch from the current branch. The commit it starts from is the fixed point for step 8. If the issue tracker closes work through PRs (GitHub and GitLab do: a PR into the default branch with a `Closes #<n>` line per issue), or the user asks for one, push the integration branch and open a draft PR after the first merge in step 6 (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets. Push again after each merge.

5. Use a fresh **implementer subagent** for each frontier ticket, each in its own worktree on its own branch. Only tickets that do not conflict run in parallel: of two that conflict, start only the one the confirmed run order puts first; the other starts after it is merged, from the new integration tip. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - reads `SKILL.md` of the `implement` skill as a file (it cannot be called through the Skill tool) and follows it for the ticket on its own branch. Every skill `implement` uses while building (`ui-design`, `test-design`, `tdd`, each `principle-*`, `comment-root-cause`) is loaded the same way, by reading its `SKILL.md`; none is skipped because the ticket is small. Follow `ui-design` through step 11. Do not start `ui-polish-chain` from a ticket. With these changes:
     - the ticket's part of `test-plan.md` is the confirmed `test-design` plan, seams included: the file is the user's confirmation that `test-design` Flow step 1 and `tdd`'s seams ask for, so it asks the user nothing; where `implement`, `test-design` or `tdd` would ask, it stops and reports blocked with the question;
     - a planned situation that is green before its code (an earlier ticket made it so, or it guards behavior that must not change) still gets its test: make it fail once by breaking the line it covers, restore it, run it green again, and say so in the report. That break, restored before the commit, is allowed in any file;
     - where `tdd` says refactoring is not part of the loop, `implement` wins: refactor is;
     - where `implement` says to change the approach after two fixes fail the same test, it stops instead (below);
     - it skips the fixed point and `code-review`: those run once, in step 8;
     - it writes its summary to `reports/<ticket>.md`, first line `Verdict: verified` or `Verdict: blocked: <premise or question>`, and lists each situation it added to the plan;
   - verifies on the surface the ticket names, or at the plan's seams when it names none: "inconclusive" or the wrong surface is not verified;
   - stops after two fixes fail the same test and reports blocked, with their shared premise in one sentence;
   - touches only its files in `test-plan.md`. A new file no other ticket lists is fine: it names it in the report, and you add it to the plan. A file outside its list that a ticket not yet merged lists: it stops and reports blocked. One only merged tickets list is fine: it names it in the report, and you add it to its list. A file in its own list is fine even when other tickets list it too: the run order already made it wait;
   - never edits the tracker's files (`.scratch/` for a local tracker);
   - merges the integration branch tip into its own branch before reporting done.

6. Once an **implementer subagent** reports verified, merge its work to the integration branch with a **merger subagent**, with `--no-ff`, one at a time, in the main checkout on the integration branch. A conflict it cannot resolve from the ticket and the spec: it aborts, and the ticket counts as blocked. After a merge, you, not the merger, copy the situations the report added or changed (such as one found `not possible`) into `test-plan.md`. A ticket blocked on a file another ticket lists: add the file to its list, and start a fresh implementer once that ticket is merged. Any other blocked ticket gets one fresh implementer with the failed premise ruled out, or the user's answer to its question; blocked again, ask the user and keep the rest of the frontier running, then start a fresh implementer with the answer.

7. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

8. Once all tickets are complete, when the spec added or changed a user interface, run `ui-polish-chain` once on the integration branch in this session. Do not hand it to a subagent: it stops for choices, and only this session can ask the user. Commit the polish changes on the integration branch. If a draft PR exists, push. Then call the Skill tool with `code-review` on the integration branch from the fixed point, with the spec and `test-plan.md`. Save its report to `code-review.md`. Fix all issues raised by the code review in a single fresh **implementer subagent**, following `implement` the same way; a finding a test already covers needs no fix: it says so. A finding it reports blocked goes to the user, as in step 6; the rest are merged. The fix implementer follows `ui-design` through step 11 and does not start `ui-polish-chain`.

9. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each ticket the way the issue tracker closes work, and report the integration branch. For a local tracker you edit `.scratch/` yourself, on the integration branch.

10. Clean up all **implementer subagent** worktrees. One with uncommitted work waits for the user's decision.
