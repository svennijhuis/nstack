# Trackers

`docs/agents/issue-tracker.md` says which tracker the repo uses and how to reach it. It wins over this file. This file says what `implement-spec` does with each one.

The frontier comes from `state.md`, not from the tracker: a blocker counts as done once it is merged into the integration branch. Tickets are resolved in the tracker only at the end (step 9).

## Local markdown

The spec and tickets live in the repo, under `.scratch/<feature-slug>/`.

- **Spec:** `.scratch/<feature-slug>/spec.md`.
- **Tickets:** every file in `.scratch/<feature-slug>/issues/`, `<NN>-<slug>.md`. The ticket id is `<NN>`.
- **Blockers:** the `Blocked by:` line of each file. `None` means it can start.
- **One writer.** Only the main session edits files in `.scratch/`, in the checkout of the integration branch. Implementers and mergers never touch `.scratch/`: two worktrees editing the same ticket file conflict. When `.scratch/` is tracked by git, commit each edit on the integration branch. When it is ignored, save it.
- **PR:** none unless the user asks. A local tracker does not close work through PRs.
- **Resolve, at step 9 only:** set the `Status:` line to `resolved`, then append under `## Comments` the merged commit and a pointer to the run folder report.

## GitHub issues

The spec is an issue. Its tickets are sub-issues of it, or the issues the user passes.

- **Spec:** `gh issue view <n> --json number,title,body,labels,comments`.
- **Tickets:** the spec's sub-issues (`gh api repos/{owner}/{repo}/issues/<spec>/sub_issues`), or the numbers the user gives. The ticket id is `<n>`, without `#`.
- **Blockers:** the native dependencies (`gh issue view <n> --json blockedBy`), or the `Blocked by: #<n>` line at the top of the body.
- **PR:** GitHub closes work through PRs. Push the integration branch and open the draft PR after the first merge, with `Closes #<n>` for the spec and every ticket.
- **Resolve:** the merged PR closes them. With no PR (the user asked for none): `gh issue comment <n>` with the merged commit, then `gh issue close <n>`.

## Another tracker

Follow the prose in `docs/agents/issue-tracker.md` for fetch, blockers and close. When it does not say how work is closed, ask once in the plan message.
