---
name: comment-root-cause
description: Use when you write a code comment, a TODO or HACK, or a lint or type suppression, or when the user asks to check the comments in a path. Asks why the comment is there and whether the code can be better, and fixes the root cause when the comment covers a shortcut or a problem.
---

When you write a comment, ask two questions:

1. **Why is this comment here?**
2. **Can the code be better, or is this the best it can be?**

Delete by default. Keep a comment only for business information the code cannot show: a business rule or decision, a fact outside our code with its source, a license header, docs that tell what the signature cannot, or a true tool marker. A tool marker you cannot confirm stays, marked as unverified. The only shortcut comment that stays is one waiting on an answer from step 1 or step 4 of Fix the root cause. Never ask whether a comment may be deleted: decide and delete.

Check only comments in lines you change, unless the person asks for a path. A comment on a line you edited, or directly above it, counts as changed. Leave other comments alone.

## Why is it there?

| Reason | Example | Do |
| --- | --- | --- |
| It explains what the code does | `// loop over the users and skip the inactive ones` | Often a shortcut in disguise. Say why the code needs it. A shortcut or a hidden failure: fix the root cause. The code is only hard to read: make it clear with a name, a type, or a smaller function, delete the comment, and keep the behaviour the same. If the comment only repeats code that is already clear, use the next row. If you only suspect the code is wrong, name the suspicion in your summary and delete the comment. |
| It only restates code that is already clear | `// add the three together` | No root-cause steps. Delete it. Rename only if a name hides what the code does; `a, b, c` in a one-line sum do not. |
| It covers a shortcut, a workaround, or an unfixed cause | `// sometimes undefined`, `// retry because flaky`, `as any`, `@ts-ignore`, `TODO`, `eslint-disable` with no rule name | Fix the root cause. This includes a suppression with no reason on the same line, and an `eslint-disable` that names no rule. A reason on the same line does not move `as any`, `@ts-ignore`, `TODO`, or that `eslint-disable` to the keep row. |
| A business rule or decision | `// orders over €500 need a manual check by finance` | Keep it. |
| A fact outside our code | `// the bank API returns 200 on failure: <link>` | Keep it, with its source: a link, or the file path if the source is code in the repo. No link and no file path: delete it, marker or not. A fact you keep that also carries a marker (`no idea why`, `HACK`, `TODO`): keep the fact, drop the marker. |
| Docs or a marker a tool needs | API docs on an exported function, a license header, `// generated`, `@ts-expect-error` in a test of that error | Keep true docs and true tool markers. API docs that only repeat the name, the arguments, or the return type add nothing: delete them. Keep API docs that tell what the signature cannot. A license header stays. A suppression you keep needs a reason on the same line. A reason that only restates the shortcut (`as any // we trust the caller`) is no reason. A false marker is not this row: `// generated` on a hand-written file is wrong: delete the marker. If you cannot tell whether the file is generated, leave the marker and say it is unverified. |

Unsure if it is a business rule? Check it: a business rule says what the business wants or decided, not what the code does. When it does not say that, delete it.

## Fix the root cause

1. Reproduce the problem with a test or a command. Run it: reading the code or a library is not reproducing. For new code with no failing case yet, running sample inputs counts. Often that is hard: then write the smallest failing test you can, or run the code with the input that breaks it. If the case in the comment passes, try variants of it. Cannot reproduce it at all? Say so and ask the person for a failing case. Never guess a fix.
2. Ask why until you reach the cause in our code. If the chain ends in a library or service we do not own, or in callers we cannot see, stop there and go to 4.
3. Fix it there. Remove the shortcut and its comment. The tests pass, or with no test runner, the command that reproduced it now passes. If the fix needs a behaviour choice (for example what to return on bad input), or code outside ours depends on what changes (a published signature or API), go to 4. One obvious fix that only our code depends on: make it.
4. A behaviour choice, a change that code outside ours depends on, too big for this task, or outside our code: ask the person in one short question that names the choice and the options, and leave that code and its comment as they are until they answer. Carry on with the other comments. When the cause is outside our code, you may offer a guard at this call site (a check that fails or returns early when that case hits) as an option, but do not add it on your own. Never decide to keep a shortcut on your own.

## Check a path

`/comment-root-cause <path>` checks the comments already in a file, folder, or repo. Delete and fix right away, without asking. Ask only when step 1 of Fix the root cause cannot reproduce the case, or for a choice from step 4, and leave that comment until the person answers. Then list what you deleted, kept, fixed and left pending, each with its reason.
