---
name: security-diff-review
description: Use when the user asks for a security check or security review of a branch, a diff, a pull request, or uncommitted work. Runs only the diff review mode of the security-audit skill, one read-only pass in this session, and reports the findings. Not for a whole-codebase audit.
---

Runs the diff review of the `security-audit` skill, which `setup-nstack-skills` installs, on one change: one packet, one read-only pass by you, one gate. It costs about one review of the diff, so it fits a subscription plan. It works in any harness that runs `node` and `git`: Claude Code, Codex, Cursor, GitHub Copilot.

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

   Missing: say so and run `setup-nstack-skills`. Set `SKILL_DIR` to the `security-audit` folder you found, and make a new temp folder for the output:

   ```sh
   SKILL_DIR=<skills folder>/security-audit
   OUT=$(mktemp -d)
   ```

   Note the absolute path of `$OUT`. When each command runs in a new shell, write that path out in every later command.

2. **Pick the change.** `BASE` is the branch the person names, else the default branch (`git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null`; when it fails, `main`). `HEAD_REF` is `HEAD`. When `git status --porcelain` shows changes, `HEAD_REF` is `WORKTREE`: say that uncommitted work is in the review.

3. **Build the packet.** Run it from the repo root:

   ```sh
   node "$SKILL_DIR/diff-review/build-packet.cjs" --base "$BASE" --head "$HEAD_REF" \
     --out "$OUT/review-packet.md" --meta "$OUT/review-meta.json" --max-diff-bytes 80000
   ```

   | Exit | Do |
   | --- | --- |
   | `0` | Go on. |
   | `10` | Nothing to review. Say so and stop. |
   | `2` | Show the error and stop. |

4. **Review.** Read `$OUT/review-packet.md` whole and follow it as the reviewer. Keep to its tool budget. Write only the JSON object it asks for to `$OUT/review-output.txt`.

5. **Gate.**

   ```sh
   node "$SKILL_DIR/diff-review/gate.cjs" --input "$OUT/review-output.txt" \
     --meta "$OUT/review-meta.json" --repo . --fail-on high --markdown "$OUT/review-comment.md"
   ```

   | Exit | Meaning |
   | --- | --- |
   | `0` | No finding at `high` or above with confidence `medium` or more. |
   | `1` | At least one finding at `high` or above with confidence `medium` or more. |
   | `2` | Your output is missing or malformed. Fix the JSON once and run the gate again. Still `2`: say the review did not finish. |
   | `4` | The diff was bigger than 80 KB, and the packet left changed lines out. Name them. Offer a review with `--max-diff-bytes 160000` or one of a smaller part. |

6. **Report.** Show `$OUT/review-comment.md`: each finding with its severity, file and line, the attack path, the impact, and the fix. Give the path of `$OUT`. Say that the findings come from reading the code, not running it: confirm one before you act on it.
