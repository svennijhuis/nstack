---
name: comment-root-cause
description: Use when you write a code comment, a TODO or HACK, or a lint or type suppression, or when the user asks to check the comments in a path. Deletes every comment in the files a change edits, fixes the root cause when the comment covers a shortcut or a problem, and writes anything worth keeping as an ADR.
trigger: check the comments
---

When you write a comment, ask two questions:

1. **Why is this comment here?**
2. **Can the code be better, or is this the best it can be?**

Delete every comment. A license or copyright header, and a tool directive the tool requires, may stay, by the table below. Code says what it does through names and structure. Anything worth keeping (a business rule, a why, a decision, a constraint, or a fact outside our code with its source) goes in an ADR, and the comment is deleted. Never ask whether a comment may be deleted: decide and delete.

Check every comment in the files this change edits: the whole file, not only the lines in the diff. Do not go through the rest of the solution or the repo, unless the person asks for a path.

## Why is it there?

| Reason | Do |
| --- | --- |
| It explains what the code does | Often a shortcut in disguise. Say why the code needs it. A shortcut or a hidden failure: fix the root cause. The code is only hard to read: make it clear with a name, a type, or a smaller function, delete the comment, and keep the behaviour the same. If the comment only repeats code that is already clear, use the next row. If you only suspect the code is wrong, name the suspicion in your summary and delete the comment. |
| It only restates code that is already clear | No root-cause steps. Delete it. Rename only if a name hides what the code does. |
| It covers a shortcut, a workaround, or an unfixed cause | Fix the root cause. This includes a lint or type suppression, and a lint suppression that names no rule. A reason next to the directive does not skip the fix. |
| A business rule, a why, a decision, a constraint, or a fact outside our code | Delete the comment and write an ADR. A fact outside our code needs its source in the ADR: a link, or the file path if the source is code in the repo. No link and no file path: delete the comment and do not write an ADR for that fact. A fact that also carries a marker is still this row: keep the fact in the ADR, drop the marker. |
| Docs or a marker a tool needs | Doc comments are comments: delete them. Names, types, and the signature say what the API is. What they cannot say and is worth keeping goes in an ADR. A license or copyright header is legal text: keep one already in the file, and keep one the repo's license or policy requires in the source file. Never remove a third-party copyright or license notice. Put no other text in the header. A tool directive (a pragma, a lint or type suppression, a generated-file marker, or a string a tool or runtime requires as input) is not a comment. Keep only what the tool requires, and only after the root cause cannot be fixed here. Delete a false marker. If you cannot tell whether a generated marker is true, leave it and say it is unverified. |

Unsure if it is a business rule? Check it: a business rule says what the business wants or decided, not what the code does. When it does not say that, delete it. When it does, write the ADR and delete the comment.

## Where the ADR goes

Write the ADR in `docs/adr/` in the same change, named `<yyyy-mm-dd>-<short-slug>.md`. If the repo already numbers its ADRs or keeps one `DECISIONS.md`, follow that. Use the format of the newest ADR there. If the folder is missing or empty, use the `## ADR` section of `references/templates.md` in the `setup-agents-md` skill. Before you add one, look at the ADRs this branch added compared to the default branch: update one about the same decision, add a file only for a different one. Do not leave a comment that points at the ADR.

## Fix the root cause

1. Reproduce the problem with a test or a command. Run it: reading the code or a library is not reproducing. For new code with no failing case yet, running sample inputs counts. Often that is hard: then write the smallest failing test you can, or run the code with the input that breaks it. If the case in the comment passes, try variants of it. Cannot reproduce it at all? Say so and ask the person for a failing case. Never guess a fix.
2. Ask why until you reach the cause in our code. If the chain ends in a library or service we do not own, or in callers we cannot see, stop there and go to 4.
3. Fix it there. Remove the shortcut and its comment. The tests pass, or with no test runner, the command that reproduced it now passes. If the fix needs a behaviour choice, or code outside ours depends on what changes, go to 4. One obvious fix that only our code depends on: make it.
4. A behaviour choice, a change that code outside ours depends on, too big for this task, or outside our code: ask the person in one short question that names the choice and the options, and leave that shortcut as it is until they answer. Move any business rule, why, decision, or constraint into an ADR and delete the comment. Move an outside fact only when it has a source (a link, or a file path in this repo); otherwise delete the comment and do not write an ADR. A required tool directive may stay. Carry on with the other comments. When the cause is outside our code, you may offer a guard at this call site (a check that fails or returns early when that case hits) as an option, but do not add it on your own. Never decide to keep a shortcut on your own.

## Check a path

`/comment-root-cause <path>` checks the comments already in a file, folder, or repo. Delete and fix right away, without asking. Ask only for a choice from step 4 of Fix the root cause. Then list what you deleted, moved to an ADR, kept and fixed, each with its reason.
