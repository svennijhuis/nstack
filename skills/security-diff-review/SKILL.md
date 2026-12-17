---
name: security-diff-review
description: Use when the user asks for a security check or security review of a branch, a diff, a pull request, or uncommitted work. Runs only the diff review mode of the security-audit skill on one change, reviews every changed line whatever the size by splitting the change into parts that each keep their callers and callees, and reports the findings. Not for a whole-codebase audit.
compatibility: Needs git, Node.js 18 or newer, the security-audit skill (setup-nstack-skills installs it), and the code-audit skill of nstack for scripts/scope-change.mjs.
---

Runs the diff review of the `security-audit` skill, which `setup-nstack-skills` installs, on one change: one packet per part, one read-only pass per packet, one gate per packet. It works in any harness that runs `node` and `git`: Claude Code, Codex, Cursor, GitHub Copilot.

It has two modes:

- **Whole change:** the person asks for a security review. You scope the change, start one runner per part, and merge their findings into one report.
- **Part mode:** `code-audit` auditor E gives you its brief (the scope file, the commits file, and the head tree), one part id, and a runner folder. You are the runner of that part: step 1, then steps 4 to 7 for that part only, and you return its findings. Step 1 finds the scripts; skip its install offer, because `code-audit` is report only.

## Rules that outrank the rest

**Diff review only.** Never start the full audit, the unit review, or the six-phase audit, even when the security-audit skill offers them. A request for the whole codebase: say this skill reviews one change, and stop.

**Every changed line is reviewed, whatever the size.** Never stop because the diff is big, and never report a review as complete while a packet left changed lines out. A big change is more parts, never less review.

**Every part keeps what is around it.** A runner reads its part's callers and callees from the scope file before it reviews: an attack path usually starts outside the changed lines.

**One runner per part.** In whole-change mode you start them. Use the first of these that you have: a tool that starts a new session, a tool that starts a subagent, or none: run them yourself, one after another, each from its own packet. A runner starts nothing itself. No second check, no baseline.

**Read only.** While you review, use only file read and search tools. Run no code of the repository. Write only to `$OUT`. `scope-change.mjs commits` writes git objects for the part commits, but no branch, tag, or ref; `git gc` removes them once git's prune grace period has passed.

**Keep the output out of the repo.** `$OUT` is a new temp folder. The report names open defects: never commit it, never paste it into a public place.

**Report, do not fix.** Show the findings. Change code only when the person asks.

## Steps

1. **Find the scripts.** Look for `security-audit/diff-review/build-packet.cjs` and for `code-audit/scripts/scope-change.mjs`: first in the skills folder that holds this skill's folder, then in the project's skills folders, then in the user folder of your harness:

   | Harness | In the project | In the user folder |
   | --- | --- | --- |
   | Claude Code | `.claude/skills/` | `~/.claude/skills/` |
   | Codex | `.agents/skills/` | `~/.codex/skills/` |
   | Cursor | `.agents/skills/`, `.claude/skills/` | `~/.cursor/skills/` |
   | GitHub Copilot | `.agents/skills/`, `.github/skills/`, `.claude/skills/` | `~/.copilot/skills/` |

   `security-audit` missing: say so. In whole-change mode, offer to run `setup-nstack-skills`, and look again once it has run. In part mode, return the Not checked line `security-audit is not installed` and stop. `code-audit` missing: say that this skill needs the `code-audit` skill of nstack, and stop. Set the paths, and make a new temp folder for the output:

   ```sh
   SKILL_DIR=<skills folder>/security-audit
   SCOPE=<skills folder>/code-audit/scripts/scope-change.mjs
   OUT=<a new empty folder in the system temp folder>
   ```

   On macOS and Linux, `mktemp -d` makes that folder.

   Note the absolute paths. When each command runs in a new shell, write them out in every later command. In part mode, `$OUT` is not used: the brief gives the files, and `$RUN` is the runner folder `code-audit` gave you.

2. **Pick the change.** Part mode: skip to step 4 with the scope file and part id you were given. Otherwise: `HEAD_REF` is the branch, commit, or pull-request head under review: the ref the person names, else `HEAD`. For a pull request, `HEAD_REF` is its head ref and `BASE` is its base ref. Otherwise set `BASE` only when the person names the merge target; the script then finds the default branch itself. Never pass the ref under review as `--base`. Set `HEAD_REF` to `WORKTREE` only when the person asks to review uncommitted work, or when the review is of the current checkout and `git status --porcelain` shows changes. Then say that uncommitted work is in the review.

3. **Scope the change**, from the repo root:

   ```sh
   node "$SCOPE" change --head "$HEAD_REF" --out "$OUT/scope.json"
   ```

   When step 2 set `BASE`, add `--base "$BASE"`. Exit `10`: the diff is empty; say so and stop. Exit `2`: show the error and stop. Then, once for the whole change, build the commit pairs of every part and write the files of the head to a folder:

   ```sh
   node "$SCOPE" commits --scope "$OUT/scope.json" --out "$OUT/commits.json"
   node "$SCOPE" head --scope "$OUT/scope.json" --into "$OUT/head"
   ```

   The head folder holds the head of the change, also when another branch is checked out; with `WORKTREE` it holds the uncommitted work too. Read code from there, never from the checkout. Then start one runner per id in `auditors.E.parts` of the scope file. Each runner gets this skill, the paths of step 1, `$OUT/scope.json`, `$OUT/commits.json`, `$OUT/head`, its part id, and its own folder `$OUT/<part>/` as `$RUN`, and runs steps 4 to 7.

4. **Find the part's commit pairs.** `SCOPE_FILE`, `COMMITS_FILE`, and `HEAD_TREE` are the three paths of step 3, or of the brief in part mode. `PART` is the runner's part id, such as `p2`. The entries of `commits` in `COMMITS_FILE` whose `part` is `PART` each give a `base` and a `head`: two commits whose diff is exactly a set of changed lines. Do steps 5 to 7 once per entry, with `PART_BASE` and `PART_HEAD` set to them and each entry's files in its own subfolder of `$RUN`:
   - an entry without `reviews` holds this part's own changed lines;
   - an entry with `reviews` holds the lines of that other part. This part reviews them again, with the extra callers and callees in its own `context.relations`.

   `COMMITS_FILE` is missing: build it with `node "$SCOPE" commits --scope "$SCOPE_FILE" --part "$PART" --out "$RUN/commits.json"`.

5. **Build the packet** from the repo root. `BUDGET` is 8, plus 2 for each file of the entry's diff, plus 1 for each 150 changed lines of the entry, rounded up, plus 1 for each entry in the part's `context.relations`, and at most 40:

   ```sh
   node "$SKILL_DIR/diff-review/build-packet.cjs" --base "$PART_BASE" --head "$PART_HEAD" --no-merge-base \
     --out "$RUN/review-packet.md" --meta "$RUN/review-meta.json" --max-diff-bytes 240000 --budget "$BUDGET"
   ```

   | Exit | Do |
   | --- | --- |
   | `0` | Go on. |
   | `10` | Nothing in this entry for a security review. Read `$RUN/review-meta.json` and name each `path` with its `reason` (`test`, `doc`, `lockfile`, `vendored`, `generated`, `binary`, `translation`). This entry is done. |
   | `2` | Show the error. The entry goes under Things we did not test, with the error. |

6. **Review.** First read the part's context in the scope file, from `HEAD_TREE`: the callers in `context.relations` (where the input comes from), the callees (where the output goes), and the whole functions in `context.functions`. Then read `$RUN/review-packet.md` whole and follow it as the reviewer. Keep to its tool budget. Write only the JSON object it asks for to `$RUN/review-output.txt`. Line numbers in the packet are the lines at the head of the change.

7. **Gate.** `--repo` is `HEAD_TREE`, so the gate checks each place against the head, not against the checkout:

   ```sh
   node "$SKILL_DIR/diff-review/gate.cjs" --input "$RUN/review-output.txt" \
     --meta "$RUN/review-meta.json" --repo "$HEAD_TREE" --fail-on high --show-low low --markdown "$RUN/review-comment.md"
   ```

   | Exit | Meaning |
   | --- | --- |
   | `0` | No finding at `high` or above with confidence `medium` or more. |
   | `1` | At least one finding at `high` or above with confidence `medium` or more. |
   | `2` | Your output is missing or malformed. Fix the JSON once and run the gate again. Still `2`: the part goes under Things we did not test, as a review that did not finish. |
   | `4` | The packet left changed lines out. The review of this entry is not done: build the packet again with twice the `--max-diff-bytes`, review again, and gate again. Do this at most three times. Still `4`: the lines the gate names go under Things we did not test. |

   In part mode, return the findings of every entry's `review-comment.md` to `code-audit` by its result schema, and stop:
   - **what:** the defect and the attack class. **why:** the missing control and the impact. **scenario:** the attack path. **check:** `security-audit diff review`, with the CWE when the finding has one. **importance:** by the table in [Report](#report). **where:** the file and line the gate checked.
   - Every entry exited `10`: `nothing_to_check` is the paths and reasons of `review-meta.json`, such as `only test files: test/app.js (test)`.
   - The lines the packet lists as `not shown`, and every entry that did not finish, go under `not_checked`.

8. **Report.** When every runner is done, write the [Report](#report) from every finding in every entry's `review-comment.md`, blocking and not. Give the path of `$OUT`.

## Report

One line on the change: the base, the head, and whether uncommitted work is in it. One line with the coverage: changed lines, lines in parts (`totals` in the scope file), parts, and parts reviewed (every entry of the part gated, or exited `10` with each path named). Then one finding per defect, `high` first, then `medium`, `low`, `question`. A defect two parts found once each is one finding:

- **Where:** `file:line`.
- **What and why:** the defect, the attack class, and the impact.
- **Scenario:** the attack path, step by step, from the attacker's input to the harm.
- **Visual:** a Mermaid diagram of the attack path, only when it crosses more than one function or service.
- **Importance:**

  | Severity and confidence from the gate | Importance |
  | --- | --- |
  | any severity, confidence `low` | `question` |
  | `critical`, `high` | `high` |
  | `medium` | `medium` |
  | `low` | `low` |

  The first row that matches wins.

No finding in any part: say so in one line. Exit `0` still reports every medium, low, and question finding the files list.

End with:

**Things we did not test:** every file the scope file leaves out, with its reason; every file a packet lists as `not shown`, with its reason (`test`, `doc`, `lockfile`, `vendored`, `generated`, `binary`, or `translation`); every part whose packet or review did not finish, with the error; and that every finding comes from reading the code, not running it: confirm one before you act on it.
