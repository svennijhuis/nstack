---
name: implement
description: "Implement a piece of work based on a spec or set of tickets, test-first with tdd and test-design, under every nstack principle skill, then commit and review with code-review."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Before you change anything, note the commit `HEAD` points at. That commit is the fixed point for `code-review` at the end.

Read `AGENTS.md` and, when they exist, the code standards file it names (by default `docs/agents/code-standards.md`) and the ADRs (by default in `docs/adr/`). They win over the habits of the existing code.

Call the Skill tool with "test-design". Follow its Flow: plan the technique, intensity, seams and situations with the user in one message, then build each situation red then green with tdd. The spec or the tickets are the test basis, never the code. When the repo has no test setup, follow test-design rule 7: design the situations, run the checks the repo has, and say in the summary that no tests ran.

While you write code, follow every nstack principle skill on each line you add or change: `principle-simplify`, `principle-functions`, `principle-naming`, `principle-dont-repeat-yourself`, `principle-data-abstraction`, `principle-error-handling`, `principle-boundaries` and `principle-file-placement`. When you write a comment, follow `comment-root-cause`. A skill that is not installed is skipped: say so in the summary.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, commit your work to the current branch.

Then call the Skill tool with "code-review". Pass the commit you noted as the fixed point, and pass the spec or tickets. Fix the findings, commit the fixes on top under the same principle skills, and give each fix that changes behavior its test through test-design. Then run typechecking and the full test suite again.

If tdd or code-review is not installed, say so once, name `/setup-nstack-skills`, and still do that step: test-first from the spec, and a review of the commits since the fixed point. If test-design is not installed, say so once, still choose the situations from the spec, and build each one red then green with tdd. When the repo has no test setup, design the situations, run the checks the repo has, and say in the summary that no tests ran.

End with a summary: what you built per ticket, the test-design summary, each skill you skipped, and the code-review findings with what you fixed and what you left and why.
