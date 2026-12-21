# Run folder

One folder per spec, outside the repo, so worktrees and subagents all reach it and nothing in it is committed by accident.

Path: `<system temp folder>/implement-spec-<spec-slug>/`. `<spec-slug>` is the kebab-case of the spec title. When the path exists, read `state.md` and go on from it: this is the same run, resumed. When it exists for another spec, stop and ask.

```text
implement-spec-<spec-slug>/
  spec.md                 the spec as fetched, with its source
  tickets/<id>.md         each ticket as fetched or as split, with its source
  plan.md                 the confirmed plan: task graph, throughput, test plan, finish
  state.md                fixed point, integration branch, one row per ticket
  log.md                  every action and why, one line each, oldest first
  notes/                  exploration notes
  reports/<id>.md         each implementer's report
```

## state.md

```markdown
# <spec title>

Integration branch: <branch>
Fixed point: <commit>

| Ticket | Blockers | Status | Branch | Worktree | Report | Merged |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | - | merged | <branch> | <path> | reports/T1.md | <commit> |
| T2 | T1 | building | <branch> | <path> | | |
```

Status is one of `waiting`, `building`, `verified`, `blocked`, `merging`, `merged`, `waits-on-user`. Only the main session writes `state.md`.

## log.md

One line per action: `<time> <ticket or -> <action>: <why>`. Write it when you act, not at the end.
