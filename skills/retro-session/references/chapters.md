# Chapters

Each chapter says which root causes it owns, what to check, and where its fix goes. Check only against the signals of the sessions you read. A check below that no signal touches gives no candidate. One exception: the No guardrail finding in chapter E needs no signal. A fix that needs a file the repo does not have yet (`AGENTS.md`, `docs/agents/`, `docs/adr/`) says so, and creates it with the templates of `setup-agents-md` only in Apply.

## A. ADRs

Owns: a decision that was made in the sessions and not written down, and a written decision the sessions did not find or broke.

- **Missing ADR.** The sessions made a real decision and no ADR records it. A real decision is a new dependency, a change to the architecture, the data model, or a public contract, a trade-off, or a rejected alternative, as the Decisions section of `setup-agents-md` says. Look for: a human who chose between options in a prompt, an agent that weighed options in its text, a dependency added to a manifest, a reverted approach. Fix: the ADR, drafted in full, in the format of the newest ADR in `docs/adr/`.
- **Decision lost between sessions.** A later session asked again, or decided differently, what an earlier session already decided. Fix: the ADR, and, when the decision was in a design or a spec, the line that says where it lives.
- **ADR not found.** An ADR covered the work and the agent did not read it: no read of `docs/adr/` in the log, and code that goes against the ADR. Root cause is navigation: fix the pointer in `AGENTS.md` or the topic file, or the ADR's title so a search finds it. Do not copy the ADR into `AGENTS.md`.
- **ADR wrong or stale.** The sessions followed an ADR and the human corrected it, or the code no longer matches it. Fix: a new ADR that supersedes it, and the status line of the old one.
- **Why in a comment.** The sessions wrote a why, a business rule, or a constraint in a code comment. Fix: the ADR, and say that `comment-root-cause` should have caught it, in chapter C.

## B. Steering files

Owns: `AGENTS.md`, `CLAUDE.md`, the files in `docs/agents/`, the glossary, and the user-level instructions file.

- **Missing fact.** The human had to tell the agent a fact about the repo that every session on this kind of task needs: a command, a folder, where a thing lives, which environment to run against. Fix: one line, in the file the agent already reads for that task. A fact for every task goes in `AGENTS.md`. A fact for one area goes in a topic file in `docs/agents/`, with a pointer in the Read when relevant section.
- **Missing pointer.** The agent searched long, or read many files, to find something a doc already says. Fix: a navigation pointer from a file it reads first.
- **Missing term.** The human used a word with a project meaning, and the agent took it the wrong way. Fix: a `**Term**:` entry in the glossary, with its `_Avoid_:` line. When `GLOSSARY-MAP.md` exists, in the glossary it points at.
- **Line that does nothing.** A line the sessions broke, again and again, with no cost, or a line no session needed: a no-op. Fix: delete it. Judge it against the sessions read, so mark it as a candidate for the deletion test, not a verdict.
- **Line in the wrong place.** A rule in `AGENTS.md` that a check could enforce goes to chapter E. A rule that only the reviewer needs goes to chapter F. Fix: move it, and delete it from `AGENTS.md`. `AGENTS.md` should get shorter over time, not longer.
- **Two files that disagree.** Fix: keep one, delete the other line.

## C. Skills

Owns: every skill the sessions called, and every skill that should have started. For each skill, write what worked and what did not, each with its evidence. A skill with nothing that did not work goes under Worked in the report, not here.

For each skill, check:

- **Trigger.** Did it start when it should? A prompt that matched its description, with no sign in the log that the skill started, is a missed trigger. A skill starts in more than one way: a skill tool call, a slash command in a human prompt, or the agent reading its `SKILL.md`. Count each one as a start. A `SKILL.md` read only as an example, not to follow it, is not a start. A skill that started on a prompt it was not for is a false trigger. Fix: the `description` in the frontmatter.
- **Steps.** Did the agent follow every step? A step skipped, done out of order, or done twice is a signal. Find why: the step is buried, it is vague, it conflicts with another skill or with `AGENTS.md`, or it costs too much context. Fix: the step's text.
- **Output.** Did the output help? Output the human ignored, overrode, or asked to redo is a signal. A step whose output nobody used is a candidate to delete.
- **Fallbacks.** A skill it calls that was not installed: did it say so once and go on, as nstack skills should? Fix: the fallback line, or the install, by `setup-nstack-skills`.
- **Conflicts.** Two skills that gave the agent opposite rules on the same line. Fix: the skill that should give way says so, by name.
- **Cost.** A skill that loaded long reference files it did not need for this task. Fix: move that part to a reference file the skill reads only when the task needs it.

The fix is a diff of the `SKILL.md` or reference file, in the style of `writing-for-agents`. Name the owner first: a skill pinned in `skills/setup-nstack-skills/external-skills.md`, or installed from elsewhere, is never edited in place. Its fix is the issue text for its source repo, and, when needed now, a line in `docs/agents/` for the repo.

## D. Prompts

Owns: the words the human gave the agent: the first prompt, each later prompt, a mid-turn message, and the ticket or spec a prompt pointed at.

For each human prompt that a signal traces back to:

- **What was missing:** the goal, the scope (what not to touch), the acceptance criteria, the ticket or spec, a constraint, the files or area, the definition of done, or the name of the skill to use.
- **What it cost:** the corrections, the redo, the questions, the wrong turn, with the signal numbers.
- **The better prompt:** the same request, rewritten with what was missing, short. Keep the human's own words where they were clear.
- **Where it should live:** a fact a prompt has to repeat in every session goes in a steering file (chapter B), not in the prompt. A shape of prompt that comes back, such as "build this ticket", becomes a template: in the issue or PR template, in `docs/agents/prompts.md`, or as a skill's arguments.

Also note prompts that worked: a prompt that led to no signal at all, for work of this size, goes under Worked as a model to copy.

## E. Automated checks

Owns: lint, format, typecheck, tests, hooks, and CI. A mistake with a fixed pattern belongs here, not in a sentence.

- **Read what exists first.** The repo's own check command, its config, its hooks, and its CI workflows. A check that already exists but is not wired in, is wired only in CI, or is silently broken is the finding. Do not propose a new one in its place.
- **No guardrail.** A repo where no pre-commit hook and no CI job runs its checks is a finding of its own, `high`. A hook that is not installed, or a CI job that never runs or cannot pass, counts as none. Fix: a pre-commit hook and a CI job that run the checks the repo has (lint, typecheck, tests), or, in a repo with none of these, the cheapest check that fits what the repo holds.
- **Caught late.** A mistake a check caught only in CI or in review, which a local run or a hook would have caught in the session. Fix: wire it earlier, or name the command in the Commands section of `AGENTS.md`.
- **Not caught.** A mechanical mistake a person or a reviewer had to point out. Fix: the cheapest check that fails on it: a rule in the linter the repo already uses, a type, a test, a hook, or a CI job. Give the config and the command. Before you propose it, run it on the repo read-only, or say that you could not.
- **Fires on good code.** A disable comment, a bypass, a `--no-verify`, or a human who told the agent to ignore a check. Fix: loosen or remove the rule. A rule that fires on good code costs every session.

## F. Code standards

Owns: judgement calls the reviewer should enforce: cross-file consistency, matching the surrounding pattern, how a concept is named or split, error and boundary conventions. The file is the one `AGENTS.md` names, by default `docs/agents/code-standards.md`.

- **Unwritten convention.** The human, or a review comment, asked for a change because of a convention no file states. Fix: one line in the code standards file, under its area, with the why when it is not obvious. This follows the Code standards rule of `setup-agents-md`.
- **Written and missed.** The standard exists and the code went against it. The reviewer did not catch it, or there was no review. Fix: the standard's wording, so a reviewer can apply it to a diff, or a pointer to it from the review skill. When the rule turns out to be mechanical, move it to chapter E.
- **Wrong or stale standard.** The human overrode a standard in the sessions. Fix: change or delete the line.
- **A `principle-*` skill that did not hold.** The code broke a rule of an nstack principle skill that ran. That is a skill finding: put it in chapter C, and link it here.

## G. Agent environment

Owns, from the `retro` skill of AI Hero: the things that made the agent slow or blind, not wrong.

- **Navigation.** Long searches for a file or fact, hidden dependencies between files. Fix: a pointer (chapter B), or a clearer file name.
- **Tool economy.** A tool call that returned far more than it needed, a slow command run again and again, a custom CLI or MCP server that wastes tokens. Fix: a narrower command, a flag, a script, or a change to that tool.
- **Information access.** A fact the agent needed and could not reach: dev server logs, a running service, a third-party dashboard, a database. Fix: tee the log to a file, give read-only access, or name where it lives.
