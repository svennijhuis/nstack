---
name: principle-boundaries
description: Use when you add or change code that calls a third-party package, library, framework, SDK or external API in source code, add a dependency, or when the user asks to check the boundaries in a path. Not for reading, explaining, reviewing or planning code unless the user asks for this check. A version bump that changes no calls, a rename, and a one-line fix that keeps a call as it is do not need it. Checks every place your code meets code you do not control so the third-party interface stays behind one boundary the repo owns, is not passed around the code, and its behavior is pinned by tests.
---

Third-party code is built to fit many users; your code needs only a small part of it. Every place that uses a third-party interface directly changes when that interface changes. Before you call third-party code, stop and check it against the rules below. Language best practice wins for how wrappers, adapters and interfaces are written. Existing code does not override it. Do not copy a leaking boundary from the repo. Never invent a new convention.

Check the third-party calls you add or change, the code that uses what they return, and the third-party calls in the code you touch (Workflow step 3). When the person asks you to check the boundaries in some code, every third-party call in that code counts as touched for this skill: fix it the same way.

## Rules

1. **Keep the third-party interface inside one boundary.** Use a third-party interface in one class or module the repo owns, or a close family of them, that gives the rest of the code only what it needs. Never pass a third-party type around the code: do not return it from, or accept it in, a public function of your own. Wrap it in a type whose interface is shaped by what the code needs, not by what the library offers. The language's standard library is not third party, unless it does I/O or the repo already wraps it.
2. **Depend on what you control.** The code outside the boundary depends on the interface the repo owns, never on the library. When the library changes, only the boundary changes. Name that interface after what the code does with it, not after the library.
3. **Learn the boundary with tests.** When you start to use a third-party API the repo does not use yet, or a part of it the repo does not use yet, write learning tests: tests that call the API the way the code will use it and check what you expect it to do. Keep them with the other tests. They cost nothing extra: when the library is upgraded, they show at once whether its behavior changed. When the repo has no test setup, do not add one: say in your summary that no tests ran.
4. **Code that does not exist yet.** When the code must work with an API that is not known or not built yet, define the interface you wish you had, in the code's terms, and write the code against it. Put an adapter between that interface and the real API once it exists. Test the code with a fake of your own interface.

## Workflow

1. Before you call third-party code, ask: where is the one boundary for this library, and what does the code need from it? Search the repo for that boundary and use it, or add to it (rule 1). Write the learning tests first for an API the repo does not use yet (rule 3).
2. After you write, check every new or changed third-party call against the rules and fix it in the code; never only report.
3. Leave the code you touch cleaner than you found it: fix every third-party call in it that breaks a rule right away, without asking, and update every caller in the repo in the same change. Leave other code alone. Leave and list in your summary a change that would break code outside the repo, or that needs code you cannot see or may not edit. Code outside the repo counts only when the repo is published (a package manifest set up for publishing, a release config, or `AGENTS.md` says so) or the code is an external contract (a public API, a serialized format).
4. Run the tests after every step and keep them passing. Summary: each boundary you added or changed and what it wraps, the learning tests you added, and what you left, with the file and the reason.
