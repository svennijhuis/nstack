---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code, one implement subagent per ticket."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

Keep a **notes directory** outside the repo, accessible by all subagents: research notes, the test plan, one report per ticket, and a log of every action you take and why.

## Steps

1. Read the spec and tickets to understand the task graph. For each ticket, write down the files it will touch: tickets name none, so read the code.

2. Plan the tests in one message to the user: the `test-design` Flow step 1 for every ticket, with the spec's seams and the ticket's acceptance criteria as the basis. Save the confirmed plan in the notes directory. Implementers do not ask again.

3. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. It saves its markdown notes in the notes directory. This lets **implementer subagents** focus on implementation rather than exploration.

4. Create the integration branch. If the issue tracker closes work through PRs, or the user asks for one, push it and open a draft PR after the first merge in step 6 (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets.

5. Use a fresh **implementer subagent** for each frontier ticket, each in its own worktree on its own branch. Two tickets that touch the same file never run at the same time. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - reads `SKILL.md` of the `implement` skill as a file (it cannot be called through the Skill tool) and follows it for the ticket, with three changes: the test plan in the notes directory is the confirmed `test-design` plan, so it asks nothing; it skips `code-review`, which runs once in step 8; and it writes its summary to `reports/<ticket>.md` in the notes directory;
   - verifies on the surface the ticket names: "inconclusive" or the wrong surface is not verified;
   - stops after two failed fixes on one premise and reports blocked, with the premise in one sentence;
   - never edits the tracker's files (`.scratch/`);
   - merges the integration branch tip into its own branch before reporting done.

6. Once an **implementer subagent** completes, merge its work to the integration branch with a **merger subagent**, with `--no-ff`, one at a time. A blocked ticket gets one fresh implementer with the failed premise ruled out; blocked again, ask the user and keep the rest of the frontier running.

7. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

8. Once all tickets are complete, call the Skill tool with `code-review` on the integration branch, with the spec and the test plan. Fix all issues raised by the code review in a single fresh **implementer subagent**, following `implement` the same way.

9. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each ticket the way the issue tracker closes work, and report the integration branch.

10. Clean up all **implementer subagent** worktrees. One with uncommitted work waits for the user's decision.
