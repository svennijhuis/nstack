---
name: principle-simplify
description: Use before and while you write, add, implement, fix, refactor, or change code in any language, in source code or tests, or when the user asks to check a path for extra code. Not for reading, explaining, reviewing or planning code unless the user asks for this check. Checks every line you add or change so the change holds only the code the requested behavior needs and is as short as it can be while it stays clear.
---

Every line is a line someone must read, test, and keep working. Default to subtraction: leave the code simpler, behind the same or a smaller surface, than you found it. Before you write code, and again after, stop and check it against the rules below. Language best practice wins for how the code is written. Existing code does not override it. Never invent a new convention.

Check the code you add or change. When the person asks you to check some code for extra code, every line in that code counts as changed for this skill: fix it the same way.

This skill does not repeat what other skills own. A copy that already exists in the repo, and removing duplication: `principle-dont-repeat-yourself`. Function size, nesting, and one thing per function: `principle-functions`. Names: `principle-naming`. Access and pass-through methods on objects: `principle-data-abstraction`. Use the standard library or the platform when it already does the job.

Another nstack skill always wins over this one. Never remove, inline, merge, or skip code another nstack skill requires: a function `principle-functions` splits out, a boundary or interface `principle-boundaries` asks for, error handling `principle-error-handling` asks for, a test `test-design` asks for, or a fix another skill makes in the code you touch. Before you apply the rules, read `AGENTS.md` and, when they exist, the code standards file it names (by default `docs/agents/code-standards.md`) and the ADRs (by default in `docs/adr/`); a file that does not exist is not a standard. A layer, file, or form those written standards require is needed too; a pattern the existing code only happens to follow is not. That code counts as needed by every rule below.

## Rules

1. **Justify every added line.** Every line you add or change traces to the requested behavior. Ask whether the code is needed at all. Delete every line that is not.
2. **No speculative code.** Add no feature, option, configuration, extension point, or parameter the request does not need. Add no guard, validator, or parser for a state that cannot happen. Input from outside the program (a file, a request, a user, a third-party answer) can always be wrong: checks on it are not speculative. Design for the use the code has, not for edge cases you imagine; a situation `test-design` lists from the basis is a real case.
3. **No forward-only abstraction.** Add no layer, wrapper, adapter, or helper that only forwards a call, and no interface with one implementation and no second reason to exist (a test double or a boundary counts as a second reason): inline it. Every layer is one more step a reader must trace. A function with one caller that does one named thing is not a layer; it stays.
4. **Subtract first.** Remove code this change makes dead or replaced, before you add new code, then build on the simpler base. When a reference holds nothing new, delete it; leave no stub. Get to the minimum before you polish.
5. **Shrink when it is too big.** When a shorter version gives the same behavior and reads as clearly, rewrite to the shorter version. Fewer lines beat elaborate boilerplate. Cut needless intermediate steps; a named value that explains an expression is not one. Shorter never means fewer functions: `principle-functions` decides how code is split. Choose clarity over brevity: never pack code into dense one-liners, nested conditional expressions, or clever constructs only to save lines.
6. **Keep the diff surgical.** Change no code the task does not need, apart from what another nstack skill tells you to fix in the code you touch. List other simplifications in your summary; do not mix them into the change.
7. **Shrink state scope.** Prefer a local over a field, a field over module state, module state over a global. Derive a value instead of keeping a copy in sync. A command that changes state stays a command: `principle-functions` rule 7 decides do or answer, and this skill's rule 8 keeps every side effect.
8. **Keep the behavior.** A simplification changes how the code works, never what it does: every output, side effect, and error stays the same.

## Workflow

1. Before you write code, search for what exists to reuse in the repo (`principle-dont-repeat-yourself` rule 2), the standard library, and the platform, and what to remove first (rule 4), and challenge the planned design so you write only the code that is needed (rules 1, 2 and 3).
2. After you write, or when you check a path, diff the change against its base, or read the requested path, and challenge every block against rules 1 to 8: keep it, remove it, or shorten it. For each value, a new reader must find at once where it comes from and what can change it; if not, cut layers (rule 3) or state (rule 7).
3. Apply every cut and rewrite right away, without asking, and update every caller in the repo in the same change. Leave and list in your summary a change that would break code outside the repo, or that needs code you cannot see or may not edit. Code outside the repo counts only when the repo is published (a package manifest set up for publishing, a release config, or `AGENTS.md` says so) or the code is an external contract (a public API, a serialized format).
4. Run the tests after every step and keep them passing, so behavior does not change. When the repo has no tests, do not add a framework; run the checks the repo has and say in your summary that no tests ran.
5. Summary: what you cut or shortened and why, and the simplifications you left out of the change (rule 6), with the file and the reason.
