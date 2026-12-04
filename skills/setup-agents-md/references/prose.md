# Prose

`/setup-agents-md prose` audits agent-facing prose. Start here. Detect, Create, and Update are other modes. For each sentence or rule in loaded instruction text, it asks whether a check or a skill step can hold it. It shows a plan. It writes only after a yes, on one local branch in the repo it changes. The person pushes. In a home repo, follow [home-repo.md](home-repo.md).

The rules that outrank the rest in the skill apply here. Advise looks for drift in the steering file and the docs. This mode looks for loaded sentences the code could hold. A finding can show up in both. Fixing it once is enough.

Outside a home repo, `prose all` and `prose <repo name>` do not apply: print the help card and stop. `prose <path>` limits the audit to that file or folder. If that path does not exist, report it and stop.

## What loaded means

**Loaded** text is in the agent's context for the work it governs, with no further open:

| Text | Why it is loaded |
| --- | --- |
| `AGENTS.md`, including a nested one | The harness reads it for that folder |
| `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` | Claude Code reads them, and a file with its own text hides `AGENTS.md` |
| A rule the harness applies with no glob: `.cursor/rules` with `alwaysApply: true`, a `.claude/rules` file with no paths, `.github/copilot-instructions.md` | In context on every request |
| The `description` in a skill's frontmatter | The harness lists it with the skill |
| The body of a `SKILL.md` under the repo, including a home repo's skills folder | In context once that skill runs |
| A reference the skill body tells the agent to read on every run, before any mode | It is in context whenever the skill runs |

Skills outside the repo, such as a user folder, are out of scope. A rule with a glob, or with only a description, is on demand. When the frontmatter does not say, and the harness docs do not settle it, treat the rule as loaded and say that assumption in the report.

**On demand**, and light: `docs/adr/`, `docs/design/`, `README*`, `docs/agents/`, a skill's `references/` that only some steps open, and any other doc the agent opens by choice.

ADRs are where the why lives. Do not propose to delete one, shorten one, or move its why into code. Flag an ADR only when a loaded file makes the agent open it on every task: a line that says to read them all, to read the folder before starting, or that pastes an ADR into loaded text. A line that says to read the ADR for the thing the task changes is a normal pointer. Leave it.

The same flag, and nothing stricter, for a README or a design folder that loaded text tells the agent to read on every task. One row per such pointer. Leave the on-demand file's sentences alone.

`CLAUDE.local.md` is personal. Report rows for it. Do not write it. Tell the person it is theirs.

## The question

Take each sentence, and each rule that is one bullet or one table row, in loaded text. Skip a heading that only names the section under it. One question:

Can this become a type, a test, a lint rule, a script, a hook, or a concrete skill step?

A concrete skill step is a step in a skill the repo already runs for that work. Propose a new skill only when the person already wanted that procedure and it has steps. Do not invent a skill to hold a sentence, and do not move a sentence into a topic file. A topic file is still prose. Create and Update already place topic files.

- **Move.** Yes, and this plan adds the check or the step. Name the file. The sentence does not stay beside the check. A sketch of a check this plan will not add is not a Move. When you are unsure the check is real, Keep, and say what you could not show.
- **Delete.** The code, the config, the tests, or the harness already hold it, or the agent already follows it, or the same rule is already in the same loaded file. No new artifact. Delete a whole sentence that fails, rather than trimming a word off a rule that still says something.
- **Shorten.** Code cannot hold it, and some words repeat a rule in the same loaded file, add a slogan, or change nothing. Keep every case, exception, and name.
- **Keep.** Code cannot hold it, and it is already short. The report says why.

Why code cannot hold a kept or shortened line is one of these, named in the cell:

- a why, a decision, or a rejected alternative. It belongs in an ADR when it is a decision about the repo's code. A skill's own rule stays in the skill.
- a fact outside the repo, with its source
- a judgment no checker can see, such as which option the person wants
- a command or a path the agent needs before it has read the repo
- the skill's own procedure, which is already the step

Do not call it judgment when a linter could check it. That one is a Move.

## Steps

1. **Inventory.** List the loaded files and the on-demand roots. Count lines as the file has them, and words as whitespace-separated tokens, frontmatter included, for every loaded file, before any edit. Do not open a secret file.
2. **Ask the question** of each loaded sentence or rule. Read the code, the linter config, the tests, the scripts, and the hooks before you say code cannot hold it. A rule the tool already enforces is Delete.
3. **Light pass** on on-demand text. Only default-load pointers.
4. **Show the plan.** The table below, the drafted edits, the loaded line and word counts before, the counts the edits would reach, and every open question, numbered, the recommended answer first. Wait. Write nothing and run no project command before a yes. Rewrite a line the person wrote by hand only when a row says so.
5. **Apply.** If the repo has uncommitted changes to tracked files, other than under `docs/design/`, stop and report it. An open design there is `tech-design`'s work in progress: leave it uncommitted. A folder that is not a git repo has no branch: say so in the plan, and on a yes write in place. Otherwise work on a new local branch `agents-md/<yyyy-mm-dd>`, with `-2`, then `-3`, when that name is taken. When the current branch starts with `agents-md/` or `home-repo/` and is not pushed, commit there. Add the checks and steps the plan names. When the plan added a runnable check, run it before deleting the sentence. If it fails because its own text is wrong (a bad path, or a name the tool rejects), fix that text once and run it again. If it still fails, or it fails because the code breaks the rule, stop and report the files. Do not weaken the check and do not delete the sentence. Otherwise delete or shorten the sentences the plan names. Commit only the files the plan names. Leave uncommitted anything a run produced that the plan did not name.
6. **Report and stop.** One outcome per plan row, the loaded line and word counts before and after, and the branch to push.

Done when every loaded sentence was classed Move, Delete, Shorten, or Keep, every Move, Delete, and Shorten row has an outcome, every Move row has its check or step in the same change, and the deleted sentence is not still sitting next to that check. A Keep is a row only when the plan shows it. When there is no Move, Delete, Shorten, or pointer, say the loaded text is already as short as the code allows, give the counts, and stop.

## Evals

Unstructured text can hurt the model, and a disciplined check of that is an eval. This mode does not run one. It has no second model and no replicate harness. When the repo already has evals, add one line to the report: which kept loaded lines to drop in one run. The person runs that. Do not write steps that imitate a full ablation.

## Output

```text
Verdict  Load    Item                          Sentence                         Where / why code cannot hold it
move     loaded  AGENTS.md:12                  do not import from legacy/      eslint rule no-restricted-imports, then delete the sentence
delete   loaded  skills/foo/SKILL.md:4         run the tests                   package.json script test already says this
shorten  loaded  skills/foo/SKILL.md:9         write clean, careful code       the concrete rule under it stays; the slogan does not change it
keep     loaded  AGENTS.md:18                  payments API only from server   no type can see which process; a boundary test was not real here because the server is not a separate package
pointer  loaded  AGENTS.md:30                  read every ADR before you start docs/adr/ would load on every task; point at the ADR for the thing the task changes

4 rows: 1 move, 1 delete, 1 shorten, 1 keep. 1 pointer.
Loaded: 80 lines, 640 words. After the plan: 61 lines, 490 words.
On demand, light: docs/adr/ (12 files), docs/design/, README.md. No other default-load pointer.
```

- The Sentence cell is the rule in a few words, not the whole paragraph.
- The last cell for keep and shorten starts with why code cannot hold it.
- Move names the file the check or step will live in.
- With no Move, Delete, Shorten, or pointer, say the loaded text is already as short as the code allows, give the counts, and stop. A Keep is a row only when the plan shows it.
