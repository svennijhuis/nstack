# nstack

The agent skills I use every day, cleaned up so anyone can use them. They work
in Claude Code, Codex, Cursor, and GitHub Copilot.

## Skills

| Skill | Say | What it does |
|---|---|---|
| `tech-design` | "tech design" | Charts a technical design as a shared map, finds every gap, claims one per session, and closes any other `open` or `waiting-on-input` gap whose outcome that answer states in full, until a developer or an agent can build from it without guessing. |
| `setup-home-repo` | "set up a home repo" | Creates, updates, audits, and cleans up one repo that holds your shared skills, steering files, MCP servers, and hooks. Local only or git, and how it hands over to `setup-agents-md`: [README](docs/skills/setup-home-repo/README.md). |
| `setup-agents-md` | "set up AGENTS.md" | Creates, trims, and audits a repo's `AGENTS.md`, keeps only what the code cannot say, and puts decisions (ADRs) and the glossary in the repo they belong to. What goes in the docs and what does not: [README](docs/skills/setup-agents-md/README.md). |
| `align-code` | "align the code" | Finds every place the code does one thing in more than one way, lets you pick the way, reports what does not match, and rewrites it one standard at a time on a local branch: [README](docs/skills/align-code/README.md). |
| `setup-nstack-skills` | "set up nstack" | Installs the external skills nstack calls, at pinned commits, after you approve the plan. |
| `comment-root-cause` | "check the comments" | Deletes every comment in the files a change edits, the whole file, not the rest of the repo. A comment that covers a shortcut means: fix the root cause. A business rule, a why, a decision, a constraint, or an outside fact with its source goes in an ADR in `docs/adr/`. A required license header and a required tool directive may stay. The agent starts it when it writes a comment: [SKILL.md](skills/comment-root-cause/SKILL.md). |
| `security-diff-review` | "security check this branch" | Runs the diff review of `security-audit` on one change: one read-only pass, then a gate that checks the findings. Reports each defect with its place, why, its attack path as a scenario, and importance (high, medium, low, or question), and ends with what it did not test. Never a whole-codebase audit: [SKILL.md](skills/security-diff-review/SKILL.md). |
| `test-design` | "check the test design" | The agent acts as the tester whenever it adds or changes behavior or writes tests, also inside `tdd`, `implement` and `code-review`: it picks the TMAP technique the behavior needs (classes and boundary values, fault paths, every way a call it makes can fail, combinations, conditions, state transitions, paths, CRUD life cycles, acceptance criteria) at the intensity the risk needs, lists the situations with ids, and builds them red then green with the `tdd` skill as table-driven tests named by situation. When a person can reach the behavior on a screen, it also clicks through the playground or dev server. Inside `code-review` it starts only through the `## Tests` section `setup-agents-md` writes in `AGENTS.md`. Inside `implement`, the `implement` skill calls `test-design` and adds a refactor step after green. When it reviews code or tests, or you ask, it reports behavior with no test first, then missing situations and tests that repeat or mask each other: [SKILL.md](skills/test-design/SKILL.md). |
| `implement` | "/implement" | Builds a spec or tickets, based on `implement` by Matt Pocock. `test-design` plans the situations, then each one goes red, green (ugly is fine), refactor with `tdd`. The refactor follows the repo's code standards and ADRs, every `principle-*` skill and `comment-root-cause`. A failing test that matches the spec or tickets is fixed in the code, never in the test. Ends with a commit and `code-review`, fixes committed on top: [SKILL.md](skills/implement/SKILL.md). |
| `implement-spec` | "/implement-spec" | Builds the result of Matt Pocock's `/to-spec` and `/to-tickets` on one integration branch, based on his `implement-spec`. One fresh subagent per frontier ticket, each running `implement` in its own worktree; tickets that touch the same file never run at the same time. Tests are planned once for all tickets, merges go one at a time, `code-review` runs once at the end. Ideas from Uncle Bob's ub-mode and pstack: [SKILL.md](skills/implement-spec/SKILL.md). |
| `check-state-flow` | "check the order state flow", "did my feature break the order flow?" | For code that writes stored state. By default: models the resource in Java, runs the model checker that comes with the skill, confirms each bug in the code, and stops when it judges the result done, and gives an SVG chart with each bug path as a red line (on a flat chart) and the bugs listed in chat with how serious and how likely each one is. Writes no code or tests unless asked; saves the model and chart under `docs/check-state-flow/`, and on a later call regenerates from the commits since the last check. Full (replay with regression tests) only when asked. Needs a JDK 17+; without one it downloads a pinned, checksum-checked JDK into a cache folder. The checker has its own self-test (`scripts/test`): [SKILL.md](skills/check-state-flow/SKILL.md). |
| `principle-functions` | "check the functions" | Strict rules for every function you write or touch: small, one thing, few arguments, do or answer, error handling in its own function. Any language: [SKILL.md](skills/principle-functions/SKILL.md). |
| `principle-naming` | "check the names" | Checks every new name against naming rules: it shows intent, no abbreviations, one word per concept, no misleading names. For a function, the name and its arguments together show the intent of each argument and the order they go in. Works in any language and follows that language's best practice, not the habits of the repo: [SKILL.md](skills/principle-naming/SKILL.md). |
| `principle-dont-repeat-yourself` | "remove the duplication" | Removes duplicated code and knowledge in the code you add, change or touch, so every piece of knowledge has one place. Copies elsewhere are listed: [SKILL.md](skills/principle-dont-repeat-yourself/SKILL.md). |
| `principle-data-abstraction` | "check the type design" | Checks every type you write or touch: an object hides its data behind behavior, a data structure only holds data, never a hybrid of both. No getters and setters by reflex, no call chains through other objects, no business logic in data transfer types or active records. Works in any language and follows that language's best practice: [SKILL.md](skills/principle-data-abstraction/SKILL.md). |
| `principle-error-handling` | "check the error handling" | Checks all error handling you add, change or touch: exceptions rather than return codes, try-catch-finally first, context with each exception, exception classes defined for the caller, the special case pattern, no null returned or passed. Any language: [SKILL.md](skills/principle-error-handling/SKILL.md). |
| `principle-boundaries` | "check the boundaries" | Checks every place your code uses third-party code: the third-party interface stays inside one boundary the repo owns, is never passed around the code, a new dependency must be needed, learning tests pin its behavior, and code that does not exist yet gets the interface you wish you had. Any language: [SKILL.md](skills/principle-boundaries/SKILL.md). |
| `principle-file-placement` | "check the file placement" | Checks every file you add, split, move or rename: read the repo layout first, place each file by its role, compare candidate folders instead of guessing, create the folder that is missing, follow the naming pattern of the sibling files, and leave no broken path. Any language: [SKILL.md](skills/principle-file-placement/SKILL.md). |
| `principle-simplify` | "check for extra code" | Runs before and while you write code: every line traces to the request, no speculative code, no single-use or forward-only abstraction, subtract first, the shorter version when it reads as clearly, a surgical diff, the smallest state scope, and the same behavior. Uses the standard library or platform when it does the job; repo duplication stays with `principle-dont-repeat-yourself`, and every other nstack skill wins over it. Any language: [SKILL.md](skills/principle-simplify/SKILL.md). |
| `code-audit` | "/code-audit" | Reviews one change and only reports. The orchestrator starts all seven auditors in new sessions, or in subagents, or one after another, and each auditor first decides whether the change has anything for it: code (every `principle-*` skill, duplication, `comment-root-cause`), tests (`test-design` review mode), fit (existing patterns, ADRs), state (`check-state-flow`, when a change can affect a stored-state flow), security (`security-diff-review`), architecture (`architecture`, not for a change that only bumps versions, edits config, docs, or formatting, or renames), and bugs (`review-agent`). Gives each auditor its own chapter of findings, links the same problem across chapters, ranks findings in each chapter high, medium, low, or question, except D State, which shows the state chart and lists paths by path number, and ends with what it did not check: [SKILL.md](skills/code-audit/SKILL.md). |
| `architecture` | "/architecture" | Finds shallow modules and leaking seams with the deletion test, says whether the code was ready for a change, and names the refactor that keeps the next change in one place, with a Mermaid before and after. Only reports: [SKILL.md](skills/architecture/SKILL.md). |
| `leaving-pr-comments` | "write the PR comments" | Drafts review comments for a pull request on GitHub or Azure DevOps, answers comments from people and bots, and posts only when you ask. In an automation with no one to ask, it follows the run's instructions instead. Each comment is one concern with a severity, the reason and the fix, and a bug comment names the scenario and its consequence. Each comment from others is checked and gets one outcome: agree, already fixed, disagree, unclear or out of scope. Every comment and reply goes through `technical-writing` and `unslop`, and one that holds code also goes through `deslop`. Covers inline comments, suggestion blocks, review summary, replies, resolving threads and votes: [SKILL.md](skills/leaving-pr-comments/SKILL.md). |
| `retro-session` | "/retro-session", "run retro-session" | Runs only when you ask. Reads one coding session or several (the current one by default), from the session logs. Lists every moment the work went back: a correction, a skipped skill step, a redo, a red check, a review comment, and every silent miss nobody corrected. Traces each one to its root cause and proposes the fix where it belongs: a missing ADR, a missing line in `AGENTS.md` or the glossary, a skill that did or did not work and the diff that fixes it, a better prompt from the human, a lint rule or CI check, or a code standard. Also lists what worked, and bugs in the code itself under Code to hand off, for `code-audit`. Saves the report under `docs/retro-session/` so a later retro finds repeats. Writes only its report until you pick, then applies the picks on a local branch: [SKILL.md](skills/retro-session/SKILL.md). |
| `ui-design` | "design the UI" | Runs before you design, redesign, or build any screen, page, dashboard, view, or user interface component, and before the first line of UI code. Sets hierarchy, type, spacing, icon, color, and content decisions first, writes them down, follows those rules while building, and checks the rendered screen against them before the work is called done: [SKILL.md](skills/ui-design/SKILL.md). |
| `ui-polish-chain` | "polish the UI" | Runs an ordered chain of Emil Kowalski's skills for new screens or an existing app: research, prototypes, layout shift, mobile feel, gestures and animations, then a final check. Stops wherever a step asks for a choice. Installs the Emil skills through `setup-nstack-skills`: [SKILL.md](skills/ui-polish-chain/SKILL.md). |

## How they work together

```mermaid
flowchart TD
    A[setup-nstack-skills<br/>once: install the external skills] --> B{More than one repo?}
    B -->|Yes| C[setup-home-repo<br/>once: skills, pointers, MCP, hooks]
    B -->|No| D[setup-agents-md<br/>lean AGENTS.md, code standards, ADRs, glossary]
    C -->|calls, per child repo| D
    D -->|code written many ways| I[align-code<br/>one or more standards per area, report]
    D --> E[tech-design<br/>per feature. One repo: start it there.<br/>Several repos: start it in the home repo]
    I --> E
    E --> F[Build<br/>agents follow AGENTS.md, one ADR per decision]
    F <-->|a test for new behavior| T[test-design<br/>technique, situations, red then green]
    F <-->|a comment in a touched file| R[comment-root-cause<br/>delete it, fix the cause, why to an ADR]
    IM[implement<br/>spec or tickets: tdd, test-design,<br/>principles, code-review] --> F
    IS[implement-spec<br/>whole spec: one implement<br/>subagent per ticket] --> IM
    F -->|before the PR| V[code-audit<br/>report only: every check, one report]
    F -->|before the PR| S[security-diff-review<br/>one read-only pass over the change]
    F -->|now and then: drift report,<br/>shipped designs become ADRs| D
    F -->|after a hard session| RS[retro-session<br/>signals, root causes, fixes to<br/>ADRs, docs, skills, prompts, checks, standards]
    RS -.->|picked fixes| D

    subgraph X[External skills, installed by setup-nstack-skills]
        MP[mattpocock/skills<br/>grilling, domain-modeling, research,<br/>codebase-design, code-review, writing-for-agents, tdd]
        PS[cursor/plugins pstack<br/>technical-writing, unslop]
        DS[cursor/plugins cursor-team-kit<br/>deslop]
        CF[cloudflare/security-audit-skill<br/>security-audit]
        OC[openai/codex<br/>review-agent]
    end

    A -.->|installs| X
    D -.->|uses| MP
    E -.->|uses| MP
    E -.->|uses| PS
    E -.->|uses| DS
    I -.->|uses| MP
    I -.->|uses| R
    T -.->|uses| MP
    IM -.->|uses| MP
    IM -.->|uses| T
    IS -.->|uses| MP
    IS -.->|uses| T
    S -.->|uses| CF
    V -.->|uses| OC
    RS -.->|uses| MP
```

Solid arrows are the order you run the skills in. Dotted arrows are skills that
another skill calls.

A design from start to shipped:

1. `/tech-design new <name>` charts the design and lists its gaps.
2. `/tech-design <name>` claims one gap per session, and closes any other `open` or `waiting-on-input` gap whose outcome that answer states in full. `/tech-design <name> batch` claims and closes every answered frontier grilling gap in that turn.
3. `/tech-design <name> ready` runs the gate. The design goes to its approvers for review. A rejected design goes back to discussion.
4. `/tech-design <name> approved` records the sign-off. Builders start.
5. After the feature ships, `/setup-agents-md` in the repo that holds the
   design asks if it shipped, turns its decisions into ADRs, and offers to
   delete the folder.

- **Each skill works alone.** A skill calls another only when it is installed.
- **Who owns what.** `setup-home-repo` owns the home repo and the one line in
  each child repo that points home. `setup-agents-md` owns the rest of a repo's
  `AGENTS.md`, its ADRs, and its glossary. `tech-design` owns `docs/design/`.
  `align-code` owns `docs/align/`. `check-state-flow` owns `docs/check-state-flow/`.
  `test-design` owns `docs/test-design/`.
  `retro-session` owns `docs/retro-session/`.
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
- `architecture` uses `codebase-design`, for the words module, interface,
  seam, depth, locality, and leverage.
- `setup-agents-md` uses `domain-modeling`, in the Terms section it writes
  into each repo.
- `test-design` and `principle-error-handling` use `tdd`.
- `security-diff-review` uses the scripts of `security-audit`.
- `code-audit` uses `review-agent`.
- `implement` uses `tdd` and `code-review`.
- `implement-spec` uses `implement` per ticket, and `code-review` once at the end, on a repo set up with `/setup-matt-pocock-skills`.
- `retro-session` uses `writing-for-agents`, for each edit to a steering file, a
  skill, or a standard.
- `ui-polish-chain` uses `prototype`, `ui-research`, `emil-design-eng`,
  `break-ui`, `fix-layout-shift`, `mobile-native`, `pick-ui-library`,
  `gestures`, `improve-animations`, `choreograph`, `learn-taste`,
  `apple-design`, `animate-expo`, `ask-sonner` and `ask-emil`.

## Install

Pick the plugin install or the copy install. Using both installs each skill twice.

Add this repo as a marketplace, then install the `nstack` plugin.

```bash
# Claude Code
claude plugin marketplace add svennijhuis/nstack
claude plugin install nstack@nstack

# Codex
codex plugin marketplace add svennijhuis/nstack
codex plugin add nstack@nstack

# GitHub Copilot
copilot plugin marketplace add svennijhuis/nstack
copilot plugin install nstack@nstack
```

Cursor reads the root `plugin.json` and the skills in `skills/`. Clone the repo
into `~/.cursor/plugins/local/nstack`, reload the window, and open Customize.

Or copy the skills into the user skills folder:

```bash
git clone https://github.com/svennijhuis/nstack
cp -R nstack/skills/* ~/.claude/skills/    # Claude Code
cp -R nstack/skills/* ~/.codex/skills/     # Codex
cp -R nstack/skills/* ~/.cursor/skills/    # Cursor
cp -R nstack/skills/* ~/.copilot/skills/   # GitHub Copilot
```

Create the target folder first if it does not exist (`mkdir -p ~/.cursor/skills`).

Then say "set up nstack" to pull in the external skills. That step still applies
after either install.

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

## License

MIT. See [LICENSE](LICENSE). Each skill's `NOTICE.md` names where its ideas
come from.
