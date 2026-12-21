# Run folder

One folder per spec, outside the repo, so worktrees and subagents all reach it and nothing in it is committed by accident.

Path: `<system temp folder>/implement-spec-<spec-slug>/`. `<spec-slug>` is the kebab-case of the spec title: the first heading of the spec, or the issue title. When the path exists, read `state.md` and go on from it: this is the same run, resumed. When it exists for another spec, stop and ask.

```text
implement-spec-<spec-slug>/
  spec.md                 the spec as fetched, with its source
  tickets/<id>.md         each ticket as fetched, with its source and blockers
  plan.md                 the confirmed plan: files per ticket, throughput, test plan
  state.md                fixed point, integration branch, one row per ticket
  log.md                  every action and why, one line each, oldest first
  notes/                  exploration notes
  reviews/code-review.md  the code-review report
  reports/<id>.md         each implementer's report
```

## state.md

```markdown
# <spec title>

Repo: <path of the main checkout>
Integration branch: <branch>
Fixed point: <commit>
Review: <pending | reviews/code-review.md, fixed in reports/review.md>

| Ticket | Blockers | Status | Branch | Worktree | Report | Merged |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | - | merged | <branch> | <path> | reports/01.md | <commit> |
| 02 | 01 | building | <branch> | <path> | | |
```

Status is one of `waiting`, `building`, `verified`, `blocked`, `merging`, `merged`, `waits-on-user`. Only the main session writes `state.md`, also when it takes a subagent's role itself. The ticket id is the file number `<NN>` for a local tracker and the issue number, without `#`, for GitHub.

## log.md

One line per action: `<time> <ticket or -> <action>: <why>`. Write it when you act, not at the end.
