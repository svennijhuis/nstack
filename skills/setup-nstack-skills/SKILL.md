---
name: setup-nstack-skills
description: Use when the user wants to set up nstack, or an nstack skill fails because a skill it calls is missing. Installs the missing external skills at the pinned commit.
compatibility: Needs git. Uses Node.js 18 or newer for scripts/check-installed.mjs; without it, the agent checks each row itself.
---

nstack skills call skills that live in other repos. This skill reads the list of those skills in [external-skills.md](external-skills.md), checks which ones are installed, and installs the missing ones at the pinned commit.

## Rules that outrank the rest

**Pin to the commit.** Install only the commit in the row. Never fetch `main` or `HEAD`. A moving branch changes the skill under the person without notice.

**Read only until the person approves.** Check and report first. Write nothing before the person approves the plan table.

**Never overwrite.** An installed skill that differs from the pinned commit is `differs`. Show the diff and ask. Never replace it without a yes.

**Copy the folder whole.** Install every file in the skill's folder, not only `SKILL.md`. Never edit what you copy.

**Never push.** This skill writes only to the local skill folder.

## Steps

1. **Find the install folder.** The default is `~/.claude/skills/`. If the person uses another harness or a project folder, ask once and use that. Ask for nothing else you can read from disk.
2. **Check the tools.** Run the commands below from the root of the repo the person works in. `<skill dir>` is the folder this skill is installed in, the one that holds this `SKILL.md`. Run `node <skill dir>/scripts/check-installed.mjs --prereqs`. Show its table. A tool that is `too old` counts as missing. A required tool that is missing: say which skills need it. No Node.js at all: walk steps 3 and 4 yourself, and say so once.
3. **Check each row** with the script, which reads [external-skills.md](external-skills.md), fetches each pinned commit, and compares every file:

   ```sh
   node <skill dir>/scripts/check-installed.mjs --folder "<install folder>" --folder .claude/skills
   ```

   `--folder` is repeatable and read in order; a relative one is read from the current folder. `--json` prints the states as JSON. Exit `0`: every row is `installed`. Exit `1`: a row needs an action. Exit `2`: a row is bad; show the line it names and stop. It gives each row one state:

   | State | Meaning | Action |
   | --- | --- | --- |
   | `installed` | The folder exists and every file matches the pinned commit | None |
   | `missing` | No folder | Install |
   | `differs` | The folder exists and a file, or a file's executable bit, differs from the pinned commit; or a folder without `SKILL.md` is in the way | Show the diff, ask. Never copy into a folder that is in the way: the copy would nest inside it |
   | `cannot check` | The pinned commit could not be fetched, or its Folder has no `SKILL.md` | Name the error; check the network or the row, run again |

4. **Print the plan table** the script printed: one line per row with name, state, action, and folder, then the count of each state. If every row is `installed`, say so and stop.
5. **Wait for approval.** Ask the person to approve the plan. A `differs` row needs its own yes.
6. **Install.** For each approved row, fetch only its folder at its commit into a new empty temp folder, then copy it to the install folder:

   `$tmp` is a new empty temp folder: on macOS and Linux, `tmp=$(mktemp -d)`; elsewhere, make one in the system temp folder.

   ```sh
   git -C "$tmp" init -q
   git -C "$tmp" remote add origin https://github.com/<owner>/<repo>.git
   git -C "$tmp" sparse-checkout set <folder>
   git -C "$tmp" fetch -q --depth 1 origin <commit>
   git -C "$tmp" checkout -q FETCH_HEAD
   cp -R "$tmp/<folder>" "<install folder>/<name>"
   ```

7. **Verify.** Run the script of step 3 again. Every approved row must now be `installed`. Report any that is not, with the error text.

## Adding a skill to the list

Add one row to [external-skills.md](external-skills.md) with the repo, the folder, and the full 40-character commit. Get the commit with `git ls-remote <repo-url> HEAD`. Add a link that points at `SKILL.md` on that commit, never on a branch.
