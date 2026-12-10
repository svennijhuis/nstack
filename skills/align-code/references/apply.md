# Apply

Rewrite the code to match one decided standard at a time. Local branch. Never push.

## Start

1. Status must be `aligned`. If not, run the report gate first.
2. Read the build, test, and lint commands from `AGENTS.md`. No build and no test command: name `/setup-agents-md` and stop. Lint is optional: some languages have no built-in linter.
3. Find the **standards file**: the code standards file that `AGENTS.md` points at, usually `docs/agents/code-standards.md`. When it points at one file per language, step 6 uses the file for the language of the standard. The file may not exist yet: the first line creates it, with the title and the opening line from the Code standards template of `setup-agents-md`. No line in `AGENTS.md` points at a standards file: name `/setup-agents-md` and stop. An agent only reads a file that `AGENTS.md` points at.
4. Branch `align/<name>`, made from the current branch. When it exists from an earlier session, check it out. Stop if the working tree is not clean.
5. The person names a standard, or you take the first by danger. One standard per session.

## One standard

1. Show the list: the standard, its exemplar, the files under `Changes`, any linter rule you would add, change, or remove, and the line you would write in the standards file by step 6. A line already in the standards file that contradicts the standard: show both and ask which one stays. The standard stays: step 6 replaces that line. The line stays: do not apply this standard. Set its gap back to `waiting-on-input` with the line in `answer or source`, set the status of the run to `discussion`, log it, commit the align folder as `align: reopen <area>`, and stop. Wait for a yes.
2. **Linter first.** If the repo already has a linter, check whether it can enforce the standard. If it can, add, change, or remove rules in its config, with a new rule at `error`, only where they enforce or conflict with this standard, and scope a new rule to the files under `Changes` when it would fail elsewhere. The config change goes in the step 8 commit. No linter in the repo, or it cannot enforce the standard: skip this step and the next, and fix by hand (step 4). Never add a linter or a plugin: use only rules the config and its installed plugins already offer. A linter that `AGENTS.md` does not list: use it, and name `/setup-agents-md` to record it.
3. **Run the linter with its fixer.** Fix every warning and error it reports for this standard in the files under `Changes`, with safe fixes only (the linter marks them auto-fixable, and behavior stays the same). Check the diff: a fix that changes behavior, public API, schema, config names, or UI is undone and done by hand.
4. **Fix by hand** what the linter cannot: change the rest of the files under `Changes` to match the exemplar. Public API, schema, config names, and UI stay as they are. Behavior stays as it is, unless the gap answer starts with `bug fix:`: then a hang, crash, or silent failure may start answering correctly. A change that needs one of them to break: stop, tell the person what would break, and find a solution together. Move it to Out of scope only when they say so.
5. Run build, test, and lint when it exists. Any fail: fix the change or revert it. Never edit a test to make it pass.
6. **Keep the standard.** Every applied standard is kept, so the next change does not bring back a rejected variant. A linter rule at `error` that runs on every file in the run's Scope, new files included, keeps it: write no line, because the standards file holds no rule a linter enforces. Anything else gets one bullet in the standards file: no linter, a linter that cannot enforce the standard, a rule that covers only part of it, or a rule scoped to the files under `Changes`. A rule that forbids the rejected variant but cannot require the chosen one covers only part: for "log through `log()`, never `console`", `no-console` keeps the second half, and the line keeps the first. The line goes under `## <Area>`, in the shape of the standards file: one plain sentence for the part no rule enforces, then `Follow the pattern in <exemplar>.` in the same bullet Leave out the source and the rejected variants: they stay in `align.md`. A line that already says the same: leave it. Comments: write no line. `comment-root-cause` and the Docs section of `AGENTS.md` keep that standard.
7. Call `code-review` on the diff. Fix what it finds.
8. Commit the code, the linter config, and the standards file as `align(<area>): <standard>`.
9. Add two lines at the end of the standard's block in `align.md`: `Applied: <that hash>` and `Kept by: <each linter rule by name, the path of the standards file, or both>`. Append one line to `log.md`, with mode `apply`. Commit both as `align: record <area>`. Stop.

## End

All standards applied: check that every standard in `align.md` has `Kept by`. Say so, and name the branch. The person reviews and pushes it. Never push.
