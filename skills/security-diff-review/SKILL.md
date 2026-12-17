---
name: security-diff-review
description: Use when the user asks for a security check or security review of a branch, a diff, a pull request, or uncommitted work. Runs only the diff review mode of the security-audit skill, one read-only pass in this session, and reports the findings. Not for a whole-codebase audit.
---

Runs the diff review of the `security-audit` skill, which `setup-nstack-skills` installs, on one change: one packet, one read-only pass by you, one gate. It works in any harness that runs `node` and `git`: Claude Code, Codex, Cursor, GitHub Copilot.

## Rules that outrank the rest

**Diff review only.** Never start the full audit, the unit review, or the six-phase audit, even when the security-audit skill offers them. A request for the whole codebase: say this skill reviews one change, and stop.

**You are the reviewer.** Follow the packet yourself. Start no sub-agents. No second check, no baseline.

**Read only.** While you review, use only file read and search tools. Run no code of the repository. Write only to `$OUT`.

**Keep the output out of the repo.** `$OUT` is a new temp folder. The report names open defects: never commit it, never paste it into a public place.

**Report, do not fix.** Show the findings. Change code only when the person asks.

## Steps

1. **Find the scripts.** Look for `security-audit/diff-review/build-packet.cjs` in the project's skills folders first, then in the user folder of your harness:

   | Harness | In the project | In the user folder |
   | --- | --- | --- |
   | Claude Code | `.claude/skills/` | `~/.claude/skills/` |
   | Codex | `.agents/skills/` | `~/.codex/skills/` |
   | Cursor | `.agents/skills/`, `.claude/skills/` | `~/.cursor/skills/` |
   | GitHub Copilot | `.agents/skills/`, `.github/skills/`, `.claude/skills/` | `~/.copilot/skills/` |

   Missing: say so, run `setup-nstack-skills`, and look again. Still missing: say so and stop. Set `SKILL_DIR` to the absolute path of the `security-audit` folder you found, and make a new temp folder for the output:

   ```sh
   SKILL_DIR=<skills folder>/security-audit
   OUT=$(mktemp -d)
   ```

   Note the absolute paths of `$SKILL_DIR` and `$OUT`. When each command runs in a new shell, write those paths out in every later command.

2. **Pick the change.** `HEAD_REF` is the branch, commit, or pull-request head under review: the ref the person names, else `HEAD`. For a pull request, `HEAD_REF` is its head ref and `BASE` is its base ref. Otherwise set `BASE` only when the person names the merge target; the script then finds the default branch itself. Never pass the ref under review as `--base`. Set `HEAD_REF` to `WORKTREE` only when the person asks to review uncommitted work, or when the review is of the current checkout and `git status --porcelain` shows changes. Then say that uncommitted work is in the review.

3. **Build the packet.** Run it from the repo root:

   ```sh
   node "$SKILL_DIR/diff-review/build-packet.cjs" --head "$HEAD_REF" \
     --out "$OUT/review-packet.md" --meta "$OUT/review-meta.json" --max-diff-bytes 200000
   ```

   When step 2 set `BASE`, add `--base "$BASE"` to that command.

   | Exit | Do |
   | --- | --- |
   | `0` | Go on. |
   | `10` | Nothing to review; `review-packet.md` was not written. Read `$OUT/review-meta.json`. If `files` is empty, the diff is empty: say so and stop. Otherwise name each `path` with its `reason` (`test`, `doc`, `lockfile`, `vendored`, `generated`, `binary`, `translation`) and stop. |
   | `2` | Show the error and stop. |

4. **Review.** Read `$OUT/review-packet.md` whole and follow it as the reviewer. Keep to its tool budget. Write only the JSON object it asks for to `$OUT/review-output.txt`.

5. **Gate.**

   ```sh
   node "$SKILL_DIR/diff-review/gate.cjs" --input "$OUT/review-output.txt" \
     --meta "$OUT/review-meta.json" --repo . --fail-on high --show-low low --markdown "$OUT/review-comment.md"
   ```

   | Exit | Meaning |
   | --- | --- |
   | `0` | No finding at `high` or above with confidence `medium` or more. |
   | `1` | At least one finding at `high` or above with confidence `medium` or more. |
   | `2` | Your output is missing or malformed. Fix the JSON once and run the gate again. Still `2`: say the review did not finish. |
   | `4` | Not a pass. No finding blocks, but the diff was bigger than 200 KB and the packet left changed lines out. Name them, and say the review is incomplete. Offer a review of a smaller part, or one with a higher `--max-diff-bytes`. |

6. **Report.** On gate exit `0`, `1`, or `4`, write the [Report](#report) from every finding in `$OUT/review-comment.md`, blocking and not. Exit `1` is the report of those findings. Give the path of `$OUT`.

## Report

One line on the change: the base, the head, and whether uncommitted work is in it. Then one finding per defect, `high` first, then `medium`, `low`, `question`:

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

No finding in that file: say so in one line. Exit `0` still reports every medium, low, and question finding the file lists.

End with:

**Things we did not test:** every file the packet lists as `not shown`, with its reason (`test`, `doc`, `lockfile`, `vendored`, `generated`, `binary`, or `translation`); the changed lines gate exit `4` names; a review that did not finish (gate exit `2` twice); and that every finding comes from reading the code, not running it: confirm one before you act on it.
