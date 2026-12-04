# setup-agents-md

How to handle docs in a repo an agent works in. The first five chapters follow Matt Pocock's video ["Delete (most of) your docs"](https://www.youtube.com/watch?v=Fj8DKMbdIzU), in his order. The rest is how this skill puts it into practice. Say "set up AGENTS.md" or type `/setup-agents-md`.

**Part 1: the idea**

1. [The problem](#1-the-problem)
2. [Make the code explain itself](#2-make-the-code-explain-itself)
3. [Why a layer of docs makes it worse](#3-why-a-layer-of-docs-makes-it-worse)
4. [What the code cannot explain](#4-what-the-code-cannot-explain)
5. [Docs are never the source of truth](#5-docs-are-never-the-source-of-truth)

**Part 2: in practice**

6. [What goes in AGENTS.md](#6-what-goes-in-agentsmd)
7. [Decisions that stay true](#7-decisions-that-stay-true)
8. [Home repo or repo](#8-home-repo-or-repo)
9. [With the other nstack skills](#9-with-the-other-nstack-skills)
10. [Commands](#10-commands)
11. [Loaded prose](#11-loaded-prose)

---

## 1. The problem

Many teams write a layer of markdown docs that explains their code, then let the agent rely on those docs instead of the code. It feels helpful. It makes the agent's output worse and costs tokens on every request.

## 2. Make the code explain itself

When an agent explores a repo, the code is what it has to go on. So the code carries the burden. It has to be formatted, sit in the right place, be split into chunks an agent can read, and keep interfaces apart from implementations so the agent takes only what it needs.

| Instead of a doc that says | Do this in the code |
| --- | --- |
| "This 3,000-line file has three parts" | Split it: one concern per file, in the folder where you would look for it. Format it. |
| "How the checkout works" | A small public interface with the implementation behind it. The agent reads the interface, not the 2,000 lines. |
| "This function returns nothing if the user is not found" | A return type that says the user may be missing, or a name that says it: `findUser` vs `getUser` |
| "Orders go through these five states" | A type or enum with those five states, and a test per transition |
| "Call `init()` before `send()`" | Make the wrong order impossible: `send` takes what `init` returns |
| "The payments folder talks to the payment provider" | Name it after what it does, or put it behind a `PaymentProvider` interface |
| "Use this pattern for new endpoints" | One clean example endpoint. Agents follow the patterns they see. |
| "Do not import from `legacy/`" | A lint rule that fails the build |
| "Format with 2 spaces, sort imports" | A formatter, run by a hook or CI |
| "This must stay under 100 ms" | A test that fails when it does not |
| "This edge case exists because of a bank bug" | An ADR in `docs/adr/` that records the why, with its source. The code stays clear through names and structure. |

The rule: **if a compiler, a test, or a linter can check it, put it there.** A doc can only hope to be read. A check runs on every change.

## 3. Why a layer of docs makes it worse

Markdown in the repo is not run and not tested against the code. So it drifts. The doc says one thing, the code says another, and nothing tells you.

Now there are two sources of truth that disagree. The agent cannot tell which one is real. It guesses, and often it picks the doc. A wrong doc is worse than no doc.

Even a correct doc costs something. `AGENTS.md` loads on every request. Every line costs tokens, and the more instructions it holds, the worse the agent follows all of them. Frontier models follow roughly 150 to 200 instructions reliably, and the harness's own system prompt already uses part of that.

## 4. What the code cannot explain

This is not "delete all docs". Some things the code cannot say. Those three stay.

### Decisions: ADRs

Code shows what was built. It cannot show what was considered instead, or why that lost. An architectural decision record (ADR) holds that: the decision, the reason, and the rejected alternatives. Keep them in `docs/adr/`. See [chapter 7](#7-decisions-that-stay-true).

### Domain language: a glossary

Does the agent know what an "order" means in your codebase? Probably not. Is it a cart, a paid cart, a shipment? A glossary says so. Keep it in `GLOSSARY.md`, one short entry per term, only terms with a meaning special to this project. The root file also tells the agent to add an entry itself, in the same change, when it meets a project term the glossary lacks or one that no longer matches the code. It calls Matt Pocock's [`domain-modeling`](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/domain-modeling/SKILL.md) skill for that, so every entry has the same shape: the term, one or two sentences on what it is, and the words to avoid. `/setup-nstack-skills` installs it. Without it, the agent writes the same shape.

```markdown
**Order**:
A paid cart. Before payment it is a cart, not an order.
_Avoid_: Purchase

**Tenant**:
A paying organisation, not a user.
_Avoid_: Account
```

### A thin navigation layer

A few lines that name the main parts of the project and what each does. It speeds up the agent's exploration. Keep it in `AGENTS.md`, three to six lines, top-level folders at most. No folder trees and no deep paths: files move, and the agent finds the rest itself.

```markdown
## Shape

- Checkout: cart to payment, in `checkout/`.
- Catalog: products and search, in `catalog/`.
```

## 5. Docs are never the source of truth

The code is the thing you read to understand the code. Docs support it. They never replace it. So delete:

| Delete | Why | Do this instead |
| --- | --- | --- |
| Explanations of how the code works | Goes stale on the next change | [Chapter 2](#2-make-the-code-explain-itself) |
| Folder trees and deep file paths | Files move. The biggest source of drift. | The thin navigation layer |
| Specs, PRDs, and plans for features that shipped | They describe an old intent, not the code | Move the decisions into ADRs. Git keeps the rest. |
| Pasted code snippets | Differ from the code within weeks | Name the module that shows the pattern |
| Style rules | A linter is faster, cheaper, and always right | Linter config, a formatter, or a hook |
| Obvious advice: "write clean code", "be careful" | The agent does it already | Nothing |
| ALL CAPS, "IMPORTANT!!!", "ALWAYS" | Shouting adds noise, not obedience | One plain sentence |
| A rule added after one bad session | They pile up into a ball of mud | Fix the cause: a test, a type, a lint rule |
| Text from `/init` or another generator | Aims for complete, not for useful | Write each line on purpose |

The test for every line: **would the agent do worse without it?** If not, delete it.

---

## 6. What goes in AGENTS.md

From Matt Pocock's [guide to AGENTS.md](https://www.aihero.dev/a-complete-guide-to-agents-md): keep the root file as small as possible, and point at the rest. Aim for under 60 lines.

| Keep | Where | Example |
| --- | --- | --- |
| One sentence on what the project is | `AGENTS.md` | "Web shop for Acme: catalog, checkout, and the admin app." |
| The thin navigation layer | `AGENTS.md` | "Checkout: cart to payment, in `checkout/`." |
| The package manager or build tool, when the stack has more than one and the repo does not pin it | `AGENTS.md` | "Package manager: <the one this repo uses>." |
| How to start, build, and test, always | `AGENTS.md` | "Start: `<command>`", "Test: `<command>`" |
| Each part of the repo and its commands: solutions, apps, infrastructure | `AGENTS.md` | "Api: entry `<solution file>`. Test: `<command>`." |
| Each pipeline: its trigger and what it does | `AGENTS.md` | "`ci.yml`: on every pull request, build and test." |
| Rules for every task that no tool can enforce | `AGENTS.md` | "Call the payments API only from the server." |
| One line per topic file | `AGENTS.md` | "Testing: `docs/agents/testing.md`. Read before you write a test." |
| Code standards: conventions no linter checks | `docs/agents/code-standards.md`, created by default | "Return errors as a `Result`, do not throw, in domain code." |
| Rules for one area only | `docs/agents/<topic>.md` | How tests are set up, API conventions |
| A procedure with steps | A skill | Releasing, migrating a database |
| Decisions | `docs/adr/` | "A relational database over a document store, because reporting needs joins." |
| Terms | `GLOSSARY.md` | "Order: a paid cart." |

This is progressive disclosure: the root file holds one line per topic, and the agent opens a topic file only when the task needs it.

**`AGENTS.md` by default.** Every harness reads `AGENTS.md`. Claude Code does from version 2.1.277, but only when no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` sits in the repo or a folder above it. So the skill writes no `CLAUDE.md` unless you need one: you ask for it, you use an older Claude Code, or one of those files is in the way. Then it is one line, `@AGENTS.md`, and all the text stays in `AGENTS.md`. A `CLAUDE.md` with text of its own is moved into `AGENTS.md`, and you choose whether the file goes or stays as that one line.

**Code standards by default.** The AI Hero guide moves language and coding rules out of the root file into their own file, one per language. This skill always proposes one: `docs/agents/code-standards.md`, linked from the root file with "Read before you write or change code." If you have no conventions to put in it, it is left out. It holds only what no tool checks. A rule a linter can enforce goes into the linter config instead. With more than one language, or past about 50 lines, it splits into one file per language. If the repo already has such a file, the skill points at it and keeps its name. The root file also tells the agent to add a line, in the same change, when the person states a convention or a review asks for one that no file holds.

**Commands by default.** The AI Hero guide lists only non-standard commands. This skill always writes Start, Build, and Test, because they are what the agent needs first. It learns them from the scripts and the pipeline. It also writes the Install line, which is the restore for a stack that has one, even when no script names it. A pipeline step leans on the steps before it and on its build agent, so each command is rewritten to run on its own in a fresh clone on Linux, macOS, and Windows: forward slashes, the exact case of the path, no path into a tool folder that differs per system, no glob or pipeline syntax, and no skip flag without the line that must run first. When the repo has linting rules, it also writes a Lint line with the config file, how to run it, and how to fix with it. No linting rules: no lint line. After you approve the plan it runs install, build, test, and lint exactly as written, in a fresh clone, to check them. It never runs a start, a deploy, or an apply.

**Repos with several parts.** One repo can hold several solutions, apps, the infrastructure, and the pipelines. The root file then gets a Parts section: per part, what it is, its entry file, and its commands. Infrastructure says how to check a change without applying it, and that applying goes through the pipeline. It all stays in the one `AGENTS.md` at the repo root, where the `.git` folder is. The skill writes no `AGENTS.md` per part.

## 7. Decisions that stay true

An ADR records a decision on a date. It does not describe the code, so a code change does not make it wrong. It can go wrong in two other ways. The video does not cover these. The rules below are nstack's own.

| Risk | What stops it |
| --- | --- |
| A decision never gets written | `AGENTS.md` tells every agent to write an ADR in the same change as the code, and to ask before it finishes: did this change contain a decision? |
| One decision gets several ADRs from one branch | `AGENTS.md` tells agents to check which ADRs the branch already added. One about the same decision is updated, not added again. |
| Code gets reverted, the ADR stays | `AGENTS.md` tells agents to add a revert ADR. When a person reverts, the pull request review checks that the revert ADR is there. |

Rules for ADRs:

- One file per decision in `docs/adr/`, named `<yyyy-mm-dd>-<slug>.md`. Two agents working at once do not conflict.
- The body stays as merged. Only the status line changes: `Accepted`, `Superseded by <file>`, or `Reverted by <file>`.
- A changed mind is a new ADR that supersedes the old one. A revert is a new ADR that says why. History stays true.
- A git revert deletes the old ADR along with the code. Restore it and set its status to `Reverted by`, so the history keeps both.
- Each ADR names the pull request or commit that made it, so you can check whether that change is still in the code.

## 8. Home repo or repo

With a home repo from `setup-home-repo`:

| Thing | Lives in |
| --- | --- |
| The skills, this one included | The home repo's skills folder, so every repo can use them |
| ADRs, glossary, topic files about a repo's code | That repo. Never the home repo. |
| A design from `tech-design` | Where you start it. One repo: start in that repo. |
| A design from `tech-design` that spans repos | The home repo, while it is open. Start `tech-design` there. It asks, and you may pick a repo instead. |
| ADRs about the home repo itself | The home repo |
| A decision that spans repos | Full ADR in the repo that owns the change, a short linking ADR in the others |

A decision belongs next to the code it changes. That is where a reader finds it and where a revert can be checked against it.

A design is different: it is a plan, and a plan for several repos has no single repo to live in. So it may stay in the home repo while it is open. An epic is a design like any other: one folder with its own name, not a folder of designs. When the feature ships, its decisions move out as ADRs into each repo they change, and the design folder is offered for deletion.

## 9. With the other nstack skills

```text
setup-home-repo          one home for skills, pointers, MCP, hooks
   ↓ adds the line that points home, then calls, per child repo:
setup-agents-md <repo>   a lean AGENTS.md, code standards, ADRs, glossary, on the same branch
   ↓
tech-design              one repo: start it there. Several repos: start it in the home repo
   ↓ build
setup-agents-md advise   now and then: reports drift and shipped designs that are not ADRs yet
setup-agents-md prose    now and then: a loaded rule becomes a check or a step, after you approve
   ↓
setup-agents-md          once shipped: decisions → ADRs, design folder → offered for deletion
```

Each skill works without the others.

- **`setup-home-repo`** owns the home repo's `## Repos`, `## Sources`, `## Tools`, and `## Environment`, and the one line in each child repo that points home. This skill never touches them. It owns the rest of each child repo's `AGENTS.md`. `setup-home-repo` calls it for the child repos you pick, after setup and after `add <repo>`, and both commit on one branch per repo. Later, when a repo's structure has changed, run `/setup-agents-md <repo>` from the home repo or `/setup-agents-md` in the repo itself. This skill's advise reports an ADR or glossary in the home repo that belongs to a child repo.
- **`tech-design`** designs are live while they are `draft`, `discussion`, or `ready`, and while `committed` and not yet shipped. This skill leaves them alone. `tech-design` has no status for shipped, so the skill asks you. After the feature ships, each real decision in Decisions so far becomes an ADR, a line that only records a fact does not, the design's project terms go into the glossary, and the folder is offered for deletion. An `abandoned` design leaves one ADR that says what was not built and why.

## 10. Commands

```text
/setup-agents-md               create or trim this repo's AGENTS.md, ADRs, and glossary
                               in a home repo: asks which repo first
/setup-agents-md <repo>        from a home repo: do the same in that child repo, on a branch
/setup-agents-md all           from a home repo: every child repo, one plan and one yes each
/setup-agents-md advise        audit the steering file, docs, and decisions. changes nothing
/setup-agents-md advise all    from a home repo: audit every child repo in one table
/setup-agents-md prose         audit loaded agent prose. proposes moves into checks or steps
/setup-agents-md prose <repo>  from a home repo: do that in one child repo, on a branch
/setup-agents-md prose all     from a home repo: every child repo, one plan, one yes, and one branch each
/setup-agents-md prose <path>  limit the audit to that file or folder
/setup-agents-md help          this card
```

Nothing is written or run before you approve the plan. Nothing is pushed.

## 11. Loaded prose

`/setup-agents-md` keeps `AGENTS.md` to what the code cannot say. `comment-root-cause` does that for comments. The gap is the rest of the text an agent loads: skill descriptions, the body of a `SKILL.md` once that skill runs, and rules that apply on every request.

`/setup-agents-md prose` asks, for each of those sentences: can this become a type, a test, a lint rule, a script, a hook, or a step in a skill the repo already runs? If yes, the plan moves it there and deletes the sentence. The sentence does not stay beside the check. If the code, the config, or the same file already holds the sentence, delete it and add nothing. If no, the plan keeps it, shortens it when words are only repeating it, and says why code cannot hold it.

It is strict on text the agent already has, and light on text the agent opens only when a task needs it:

| Text | How hard the audit is |
| --- | --- |
| Loaded: `AGENTS.md`, `CLAUDE.md`, always-applied rules, skill descriptions, `SKILL.md` bodies | Every sentence |
| On demand: `docs/adr/`, `docs/design/`, READMEs, topic files, and a skill reference that only some steps open | Only when a loaded line makes the agent open them on every task |

A reference the skill reads on every run, before any mode, counts as loaded.

ADRs stay the place for why. The audit does not propose to delete one or to turn its why into code. It flags an ADR only when something loaded tells the agent to read them all up front. "Read the ADR for the thing you are changing" is a normal pointer.

It reports and proposes. On a yes it writes on one local branch in that repo. `prose all` does that once per repo. It does not push. It does not run a blinded eval. When the repo already has evals, the report names kept lines worth leaving out of one run, and you run that.

The idea is poteto's: unstructured text in the repo can hurt the model, and a rule that can live in code should move there. See the [notice](NOTICE.md).
