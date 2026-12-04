# nstack

The agent skills I use every day, cleaned up so anyone can use them. They work
in Claude Code, Codex, Cursor, and GitHub Copilot.

## Skills

<!-- skills-table:start -->
| Skill | Say | What it does |
|---|---|---|
| `align-code` | "align the code" | Use when the user wants to align a codebase on one set of code standards and principles, find where the code does the same thing in different ways, and decide which way wins. [README](docs/skills/align-code/README.md). |
| `comment-root-cause` | "check the comments" | Use when you write a code comment, a TODO or HACK, or a lint or type suppression, or when the user asks to check the comments in a path. Deletes every comment in the files a change edits, fixes the root cause when the comment covers a shortcut or a problem, and writes anything worth keeping as an ADR. [SKILL.md](skills/comment-root-cause/SKILL.md). |
| `principle-dont-repeat-yourself` | "remove the duplication" | Use when you write, review, or refactor code in any language. Removes duplicated code and duplicated knowledge in the code you add, change, touch or review, so every piece of knowledge has one place. [SKILL.md](skills/principle-dont-repeat-yourself/SKILL.md). |
| `principle-functions` | "check the functions" | Use when you write, review, or refactor code in any language and add or change a function or method. Checks every function you write or touch against strict rules so it is small, does one thing, and is easy to read. [SKILL.md](skills/principle-functions/SKILL.md). |
| `principle-naming` | "check the names" | Use when you write, review, or refactor code in any language and add or change a name for a variable, function, class, constant, or file. Checks every new name against naming rules so it shows its intent. [SKILL.md](skills/principle-naming/SKILL.md). |
| `setup-agents-md` | "set up AGENTS.md" | Use when the user wants to create, update, trim, or audit a repo's AGENTS.md, or set up its commands, code standards, decisions (ADRs), and glossary. [README](docs/skills/setup-agents-md/README.md). |
| `setup-home-repo` | "set up a home repo" | Use when the user wants to create, update, audit, or clean up a home repo that holds shared skills, steering files, MCP servers, and hooks for many repos. [README](docs/skills/setup-home-repo/README.md). |
| `setup-nstack-skills` | "set up nstack" | Use when the user wants to set up nstack, or an nstack skill fails because a skill it calls is missing. Installs the missing external skills at the pinned commit. [SKILL.md](skills/setup-nstack-skills/SKILL.md). |
| `tech-design` | "tech design" | Use when the user wants to write, continue, review, or finish a technical design or design doc for a feature, API, integration, or data change. [SKILL.md](skills/tech-design/SKILL.md). |
<!-- skills-table:end -->

## How they work together

```mermaid
flowchart TD
    A[setup-nstack-skills<br/>once: install the external skills] --> B{More than one repo?}
    B -->|Yes| C[setup-home-repo<br/>once: skills, pointers, MCP, hooks]
    B -->|No| D
    C -->|calls, per child repo| D[setup-agents-md<br/>lean AGENTS.md, code standards, ADRs, glossary]
    D -->|code written many ways| I[align-code<br/>one or more standards per area, report]
    I --> E
    D --> E[tech-design<br/>per feature. One repo: start it there.<br/>Several repos: start it in the home repo]
    E --> F[Build<br/>agents follow AGENTS.md, one ADR per decision]
    F <-->|a comment in a touched file| R[comment-root-cause<br/>delete it, fix the cause, why to an ADR]
    F -->|now and then| G[setup-agents-md advise<br/>reports drift and shipped designs]
    G -->|once a feature has shipped| H[setup-agents-md<br/>shipped decisions become ADRs,<br/>the design folder is offered for deletion]
    H --> E
```

A design from start to shipped:

1. `/tech-design new <name>` charts the design and lists its gaps.
2. `/tech-design <name>` closes one gap per session.
3. `/tech-design <name> ready` runs the gate and writes the tickets.
4. `/tech-design <name> committed` records the sign-off. Builders start.
5. After the feature ships, `/setup-agents-md` in the repo that holds the
   design asks if it shipped, turns its decisions into ADRs, and offers to
   delete the folder.

- **Each skill works alone.** A skill calls another only when it is installed.
- **Who owns what.** `setup-home-repo` owns the home repo and the one line in
  each child repo that points home. `setup-agents-md` owns the rest of a repo's
  `AGENTS.md`, its ADRs, and its glossary. `tech-design` owns `docs/design/`.
  `align-code` owns `docs/align/`.
- **One branch per repo.** The two setup skills put every change to a repo on
  one local branch, after you approve the plan. You review and push it.
  `tech-design` writes only its design folder and commits nothing. You commit
  it.
- **`AGENTS.md` by default.** Claude Code reads it from version 2.1.277. A
  `CLAUDE.md` is written only when you ask for one, use an older Claude Code,
  or another `CLAUDE.md` hides `AGENTS.md`. Then it is one line: `@AGENTS.md`.

The details are in the READMEs of
[setup-home-repo](docs/skills/setup-home-repo/README.md) and
[setup-agents-md](docs/skills/setup-agents-md/README.md).

Some skills call skills that live in other repos. Run `setup-nstack-skills` to
install them. The list is in
[external-skills.md](skills/setup-nstack-skills/external-skills.md):

- `tech-design` uses `grilling`, `domain-modeling`, `research`,
  `codebase-design`, `writing-for-agents`, `deslop`, `technical-writing`, and
  `unslop`.
- `align-code` uses `grilling`, `domain-modeling`, `research`,
  `codebase-design`, `code-review`, `comment-root-cause`, and
  `writing-for-agents`.
- `setup-agents-md` uses `domain-modeling`, in the Terms section it writes
  into each repo.

## Install

```bash
git clone https://github.com/svennijhuis/nstack
cp -R nstack/skills/* ~/.claude/skills/    # Claude Code
cp -R nstack/skills/* ~/.codex/skills/     # Codex
cp -R nstack/skills/* ~/.cursor/skills/    # Cursor
cp -R nstack/skills/* ~/.copilot/skills/   # GitHub Copilot
```

Create the target folder first if it does not exist (`mkdir -p ~/.cursor/skills`).

Then say "set up nstack" to pull in the external skills.

With a home repo, `setup-home-repo` moves the skills from the user folder into
it, after you approve the plan.

## Requirements

- Network access for `setup-nstack-skills`, to fetch external skills at their
  pinned commit.
- A git repo to work in, or a local-only home repo. `tech-design` writes to
  `docs/design/<yyyy-mm-dd>-<name>/` relative to the folder the agent runs in.
  Start the agent in the repo that should hold the design. With a home repo,
  start in the child repo the design is about. When the design spans several
  repos, start in the home repo. Either way its decisions end up as ADRs in
  the repos they change. See [setup-agents-md](docs/skills/setup-agents-md/README.md).

## Make them yours

These are starting points. Edit them. Put personal settings in your
user-level instructions file or in a repo's `AGENTS.md`, so you can update the
skills without losing them.

## Skills table

The skills table is generated from each `skills/*/SKILL.md` frontmatter. `description` is the text. `trigger` is the Say phrase. With no `trigger`, a `Say "..."` line in that skill is the phrase. Rows are in name order. The link is `docs/skills/<name>/README.md` when that file exists, and `skills/<name>/SKILL.md` otherwise.

```bash
python3 scripts/skills-table.py
python3 scripts/skills-table.py --check
```

`--check` exits non-zero when the table is stale. To run that check before each commit:

```bash
ln -sf ../../scripts/hooks/pre-commit .git/hooks/pre-commit
```

The hook checks the files that will be committed. Stage `README.md`, `skills`, and `docs/skills` with the change.

## License

MIT. See [LICENSE](LICENSE). Each skill's `NOTICE.md` names where its ideas
come from.
