---
name: principle-naming
description: Use when you add or rename a variable, parameter, field, property, function, method, class, type, constant, or file in source code or tests, or when the user asks to check the names in a path. Not for reading, explaining, reviewing or planning code unless the user asks for this check. Edits that add no new name do not need it. Checks every new name against naming rules so it shows its intent.
---

Before you add a name, stop and check it against the rules below. Language best practice wins: casing (`snake_case`, `camelCase`, `PascalCase`), suffixes such as `Async`, and the usual names of the language and its frameworks. Existing code does not override it. Do not copy a bad name from the repo. Never invent a new convention.

Check the names you add or change, an existing name your new name could be confused with (rule 6), and wrong names in the code you touch (Workflow step 3). When the person asks you to check the names in some code, fix the wrong names in that code the same way.

## Rules

1. **Reveal intent.** This holds for every name: variables, functions, classes, constants, files. A reader knows what it is, why it exists, and how it is used without reading the code, so the code is not hard to follow. A name that needs a comment needs a better name. A name that does not tell what the thing does is wrong, even when it is short: rename it. Take care with names: when you find a better name for a name you add or change, use it.
   `d`, `list1`, `data`, `temp` become `daysSinceCreation`, `activeCustomers`, `unpaidInvoices`.
2. **No abbreviations or encodings.** Write the words out. No type prefixes or noise words (`strName`, `m_count`, `theList`). Well-known short forms (`id`, `url`) are fine. The reader must never have to translate a name in their head to know what it means. Clarity beats cleverness: write a name others understand at once, not one that shows how smart the writer is.
3. **Pronounceable and searchable.** Use a name you can say out loud, so people can talk about the code without spelling it. Use real words, not made-up letter strings. Use a name you can find with a search across the codebase: single letters and bare numbers match everywhere and cannot be found. The more places use a name, the easier it must be to search for. No single letters outside a tiny loop (`i`). A magic number becomes a named constant (`MAX_RETRIES`, not `5`).
4. **Length follows scope.** Small scope, short name. Public API, module level, and fields get a descriptive name. Prefer a short name, but do not be afraid of a long one: a long name that tells what the thing does beats a short name that does not.
5. **One word per concept.** Pick one word for a concept (`fetch` or `get`) and use it on every name you add or change. Never use one word for two ideas: when the same word means two things, the reader has to guess which one is meant.
6. **Make real distinctions.** No `ProductData` next to `ProductInfo`, no `user1` and `user2`. Two names that differ must mean different things. The name tells the reader what the difference is, so a programmer knows which function to call. When you add something next to an existing name it could be confused with, rename the existing one too so the difference is clear in both. This holds for public names too: rename them and update every use (Workflow step 3).
7. **Do not mislead.** `accountList` that is not a list, or `isValid` that also saves, lies to the reader. A word with a fixed meaning in programming (a type or data structure name) goes in a name only when the thing really is that; otherwise use the plain plural. Avoid names that mean the same thing or differ only slightly: the reader cannot tell which one to use.
8. **Use the domain language.** `Invoice`, not `DataRecord`. The readers are programmers, so a technical name from the solution domain (a known pattern, algorithm or data structure) is usually the best choice when it fits. Use a name from the problem domain when there is no technical term for it. Use the terms in the project's glossary. `AGENTS.md` points to it, wherever it lives (`GLOSSARY.md`, `docs/glossary.md`). Without a pointer, look for a file with that name.
9. **Give names context.** A name that only makes sense next to its sibling names loses its meaning when it is used alone, and the reader cannot tell what it belongs to. Do not leave a name in that situation. Put related names together in a class, type or function so the context is clear. Only when that is not possible, add the context to the name itself. Do not add context to a name that is already clear, or context the reader already has from the surrounding class or module. A shorter name is better as long as it is clear and follows the other rules.

## By kind of name

| Kind | Do |
| --- | --- |
| Function, method | A verb or verb phrase for the one thing it does (`calculateTotal`). Accessors and mutators are named for the value they read or set, with `get` or `set` in front where the language does that. Predicates follow the Boolean row. Where the language uses properties, follow its property naming instead. An "and" or "or" in the name means it does too much: split it. Name what it does, not how. The name and its arguments together tell the reader the intent of each argument and the order they go in, so the caller never has to open the signature. If they do not, the name is wrong: rename it. |
| Boolean, predicate | Reads as a yes/no question (`isActive`, `hasPermission`, `canRetry`). Positive form: `isEnabled`, not `isNotDisabled`. |
| Class, type, object | A noun or noun phrase (`Customer`), never a verb. Avoid vague words like `Manager`, `Processor`, `Helper`, `Util`, `Data`, `Info`. The language's best practice wins: role words from the language or framework (`Handler`, `Controller`, `Repository`) are fine when the class really plays that role. |
| Collection | Plural or descriptive (`users`, `orderById`). Add a type word only when the collection really is that type. |
| Constant | The meaning, not the value (`DEFAULT_TIMEOUT_SECONDS`, not `THIRTY`). |
| File, module | The main thing it holds. |

## Workflow

1. At each new name, ask: does it show its intent, and would a new teammate understand it?
2. After you write, read every new or changed name against the rules and rename where needed. When you later find a better name for a name you added or touched, rename it.
3. When you touch code and see a wrong name in it, fix it: leave the code you touch cleaner than you found it. Fix wrong names right away, public names too (public types, methods, fields, properties): do not ask, apply the rules. Update every use of the renamed name in the repo in the same change. Do not change any other code you do not touch. Leave and list in your summary a change that would break code outside the repo, or that needs code you cannot see or may not edit. Code outside the repo counts only when the repo is published (a package manifest set up for publishing, a release config, or `AGENTS.md` says so) or the code is an external contract (a public API, a serialized format).
