# Sources

Read everything here read-only. A source you cannot read goes under Not checked in the report, with what it leaves out.

## Find the sessions

Each harness keeps its logs in its own place. Look in the one you run in first.

| Harness | Where | One session |
| --- | --- | --- |
| Claude Code | `~/.claude/projects/<working folder, with each / as ->/` | `<session id>.jsonl` |
| Codex | `~/.codex/sessions/<yyyy>/<mm>/<dd>/` | `rollout-<time>-<id>.jsonl` |
| Other, or no log found | ask the person for the log path or an export | |

- **The current session:** in Claude Code, the newest `.jsonl` in the folder of the working folder. In Codex, the newest rollout file whose `session_meta` names the working folder.
- **Several sessions:** filter by the start time, the branch, or the working folder in each log's header. Run the digest on each one.
- **A branch, a ticket, or a PR:** the sessions whose branch matches, or whose prompts name the ticket or the PR.
- **A subagent or a sidechain:** read it as part of the session that started it. Say so in the Signals table.

## Read a session

Run `python3 -I scripts/digest.py <log>` from this skill's folder. It prints the session id, the branch, the working folder, the start and end time, then one line per event: each human prompt (also one sent mid-turn), each interrupt or rejected tool call, each skill call, each tool call, and each tool error. It leaves out tool output that is not an error.

- Read the digest first. Open the raw log only around a signal, to quote it or to see a tool result.
- `--full` keeps long text. Use it on one session at a time.
- A log the digest cannot read: read the raw log in parts, and say so once.

What to look for in the digest:

| Line | Can be a signal for |
| --- | --- |
| `HUMAN` after the first prompt | a correction, a missing fact in the first prompt (D), a rule nobody wrote down (B, F) |
| `HUMAN (mid-turn)` | the agent going the wrong way while the human watched (D, or the skill that drove the turn) |
| `INTERRUPT`, `REJECTED` | the agent about to do the wrong thing (C, D, B) |
| `SKILL` | which skills ran, in what order, and with what arguments (C) |
| the same file read or searched again and again | a missing navigation pointer (B, G) |
| `TOOL ERROR` on a check command | a mistake a check caught late, or a check that fails on good code (E) |
| the same code written twice | a redo (A, C, F) |

## The rest

- **Commits:** `git log` of the branches the sessions worked on, against their merge base with the default branch. Fixup, revert, and "address review" commits are signals.
- **The setup files:** `AGENTS.md` (and a `CLAUDE.md` that points at it), the code standards file it names (by default `docs/agents/code-standards.md`), the other files in `docs/agents/`, `GLOSSARY.md` or `CONTEXT.md`, `docs/adr/`, the issue and PR templates, and the user-level instructions file when the harness has one.
- **The checks:** the repo's lint, typecheck, test, and format commands in its manifest or build tool, their config files, pre-commit hooks, and CI workflow files. Note what runs where: locally, in a hook, in CI, or nowhere.
- **The skills:** the `SKILL.md` of each skill the sessions called, and of each skill whose description should have matched a prompt. For each one, note who owns it: this repo, the home repo, `skills/setup-nstack-skills/external-skills.md` (pinned), or another install.
- **Earlier retros:** every report in `docs/retro-session/`.
- **The pull request**, only when the sessions built one: its description, its review threads from people and bots, and its CI runs. Pick the host by the `origin` remote, as `leaving-pr-comments` does: GitHub with `gh`, Azure DevOps with `az repos pr`.
