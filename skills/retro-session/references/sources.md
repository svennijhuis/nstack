# Sources

Read everything here read-only. A source you cannot read goes under Not checked in the report, with what it leaves out.

## Read a session

Logs get large, so do not read one whole. Search it for the events below first, then read the lines around each signal, to quote it or to see a tool result.

Look for:

| Event | Can be a signal for |
| --- | --- |
| a human prompt after the first one | a correction, a missing fact in the first prompt (D), a rule nobody wrote down (B, F) |
| a message sent mid-turn, wherever the harness stores it | the agent going the wrong way while the human watched (D, or the skill that drove the turn) |
| an interrupt or a rejected tool call | the agent about to do the wrong thing (C, D, B) |
| a skill start: a skill tool call, a slash command in a human prompt, or a read of its `SKILL.md` to follow it (not only as an example) | which skills ran, in what order, and with what arguments (C) |
| the same file read or searched again and again | a missing navigation pointer (B, G) |
| a failed check command | a mistake a check caught late, or a check that fails on good code (E) |
| the same code written twice | a redo (A, C, F) |

## The rest

- **Commits:** `git log` of the branches the sessions worked on, against their merge base with the default branch. Fixup, revert, and "address review" commits are signals. Read the diff of those branches too, and compare it with `docs/adr/`, the code standards file, and the steps of the skills the sessions started. A break nobody corrected is a silent miss.
- **The setup files:** `AGENTS.md` (and a `CLAUDE.md` that points at it), the code standards file it names (by default `docs/agents/code-standards.md`), the other files in `docs/agents/`, `GLOSSARY.md`, `CONTEXT.md`, or `GLOSSARY-MAP.md` and the glossaries it points at, `docs/adr/`, the issue and PR templates, and the user-level instructions file when the harness has one.
- **The checks:** the repo's lint, typecheck, test, and format commands in its manifest or build tool, their config files, pre-commit hooks, and CI workflow files. Note what runs where: locally, in a hook, in CI, or nowhere.
- **The skills:** the `SKILL.md` of each skill the sessions started (a skill tool call, a slash command in a human prompt, or a read of its `SKILL.md` to follow it), and of each skill whose description should have matched a prompt. For each one, note who owns it: this repo, the home repo, `skills/setup-nstack-skills/external-skills.md` (pinned), or another install.
- **Earlier retros:** every report in `docs/retro-session/`.
- **The pull request**, only when the sessions built one: its description, its review threads from people and bots, and its CI runs. Pick the host by the `origin` remote, as `leaving-pr-comments` does. GitHub: `gh`. Azure DevOps: show the PR with `az repos pr`, and read its review threads with the pull request threads REST API through `az devops invoke`, as `leaving-pr-comments` does.
