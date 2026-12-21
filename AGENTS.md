# nstack

Agent skills for Claude Code, Codex, Cursor, and GitHub Copilot. Each skill is plain Markdown that an agent reads.

## Shape

- Skills: one folder each, with `SKILL.md` and optional `references/`. In `skills/`.
- Docs for people: a README or NOTICE per skill. In `docs/skills/`.
- External skills nstack calls, pinned by commit: `skills/setup-nstack-skills/external-skills.md`.

## Commands

- Check skills: `python3 -I .github/scripts/check-skills.py .`. Run it before you finish a change to a skill or a doc.
- Test `check-state-flow`: see `.github/workflows/check-state-flow.yml`.

## Pipelines

- `.github/workflows/check-skills.yml`: on pull requests, checks skill names, links, and anchors.
- `.github/workflows/check-state-flow.yml`: on pull requests that touch `check-state-flow`, tests its checker.

## Read when relevant

- Writing or changing a skill: `docs/agents/skills.md`.
- Code standards, for review: `docs/agents/code-standards.md`.
- Writing a prompt or a ticket: `docs/agents/prompts.md`.
- Decisions: `docs/adr/`. Read before you change something an ADR covers.

## Decisions

- When a change makes a real decision, add an ADR in `docs/adr/` in the same change. A real decision is a new dependency, a change to how a skill works, a trade-off, or a rejected alternative. Use the format of the newest ADR there.
