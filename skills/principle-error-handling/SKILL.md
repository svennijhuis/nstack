---
name: principle-error-handling
description: Use when you write, review, or refactor code in any language and add or change error handling, an exception, a try-catch, or code that returns or passes null. Checks every error path you write or touch so it uses exceptions rather than return codes, defines its scope with try-catch-finally, gives each exception enough context, defines exception classes for the caller, uses the special case pattern, and never returns or passes null.
---

Error handling decides what a caller can expect when something fails. Before you write code that can fail, stop and check it against the rules below. Language best practice wins: how the language and its frameworks raise, catch and report errors. Existing code does not override it. Do not copy a bad error-handling shape from the repo. Never invent a new convention.

Check the error handling you add or change, the code that calls it, and the error handling in the code you touch (Workflow step 4). When the person asks you to check the error handling in some code, fix it the same way.

## Rules

1. **Exceptions, not return codes.** Use exceptions rather than return codes or error flags. Never signal an error with a return code or an error flag that the caller must check.
2. **Write try-catch-finally first.** When code can throw, write the try-catch-finally statement first. Code in the try block can abort at any point and resume in the catch, so the try is like a transaction: the catch must leave the program in a consistent state. The try-catch defines the scope and what a caller should expect.
3. **TDD for the rest.** After you define the scope with try-catch, use TDD to build the rest of the logic: write tests that force the exceptions, then add behavior to the handler to satisfy the tests. Follow the external `tdd` skill for this (see `skills/setup-nstack-skills/external-skills.md`).
4. **Context with the exception.** Provide context with exceptions: enough information to determine the source and the location of the error. Create informative error messages that say which operation failed and what type of failure it was, and pass them along with the exception.
5. **Exception classes for the caller.** Define exception classes in terms of the caller's needs, how the caller will catch them, not by the source of the error. Wrap a third-party API so its exceptions are translated into one type the caller handles.
6. **Special case pattern.** Define the normal flow with the special case pattern: create a class, or configure an object, that handles the special case. The client does not have to deal with exceptional behavior: that behavior is encapsulated in the special case object.
7. **Don't return null.** Never return null. When a third-party API you call returns null, wrap that method in one that throws an exception or returns a special case object (rule 6).
8. **Don't pass null.** Never pass null into a method. Unless an API expects null, avoid passing null wherever possible.

## Workflow

1. At each new error path, ask: what can throw, and what should the caller expect?
2. Write the try-catch-finally statement first (rule 2). Then use TDD to build the rest of the logic (rule 3).
3. After you write, read every new or changed error path against the rules and fix every one that breaks a rule. Do the fix in the code; do not only report that it could be fixed. Replace return codes and error flags with exceptions, add context to exceptions, translate third-party exceptions into one type, replace returned null and passed null, and use a special case object where the client deals with exceptional behavior.
4. When you touch code and see error handling that breaks a rule, fix it: leave the code you touch cleaner than you found it. Fix it right away, public code too: do not ask, apply the rules. In the same change, update every caller in the repo. Do not change any other code you do not touch. Only when a change would break code outside the repo (a published package, an external contract), leave it and list it in your summary.
5. Run the repo's tests after every step and keep them passing, including the tests that force the exceptions (rule 3). When the repo has no tests, do not add a test framework: run the checks the repo has (build, type check, lint) and say in your summary that no tests ran.
6. End with a summary that lists each error path you changed and what you changed in it, and what you left with the file and the reason.
