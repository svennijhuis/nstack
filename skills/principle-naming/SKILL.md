---
name: principle-naming
description: Use when you write, review, or refactor code in any language and add or change a name: a variable, function, class, constant, or file.
---

Language best practice wins: casing (`snake_case`, `camelCase`, `PascalCase`), suffixes such as `Async`, and the usual names of the language and its frameworks. Existing code does not override it. Copy no bad name from the repo, and add no convention of your own.

Check the names you add or change, an existing name your new name could be confused with (rule 6), and wrong names in the code you touch (Workflow step 4). When the person asks you to check the names in some code, fix the wrong names in that code the same way.

## Rules

1. **Reveal intent.** This holds for every name: variables, functions, classes, constants, files. A reader knows what it is, why it exists, and how it is used without a comment and without reading the body. A name that does not tell what the thing does is wrong, even when it is short: rename it.
   `d`, `list1`, `data`, `temp` become `daysSinceCreation`, `activeCustomers`, `unpaidInvoices`.
2. **No abbreviations or encodings.** Write the words out. No type prefixes or noise words (`strName`, `m_count`, `theList`). Well-known short forms (`id`, `url`) are fine. Write a name someone understands at once, without translating it.
3. **Pronounceable and searchable.** Use a name you can say out loud, made of real words, so people can talk about it without spelling it. Use a name you can find with a search across the codebase: single letters and bare numbers match everywhere and cannot be found. The more places use a name, the easier it must be to search for. No single letters outside a tiny loop (`i`). A magic number becomes a named constant (`MAX_RETRIES`, not `5`).
4. **Length follows scope.** Small scope, short name. Public API, module level, and fields get a descriptive name. A long name that tells what the thing does beats a short one that does not.
5. **One word per concept.** Pick one word for a concept (`fetch` or `get`) and use it on every name you add or change. Never use one word for two ideas: when the same word means two things, the reader has to guess which one is meant.
6. **Make real distinctions.** No `ProductData` next to `ProductInfo`, no `user1` and `user2`. The name says what the difference is. When you add something next to an existing name it could be confused with, rename the existing one too, public names included, and update every use (Workflow step 4).
7. **Do not mislead.** `accountList` that is not a list, or `isValid` that also saves, lies to the reader. A word with a fixed meaning in programming (a type or data structure name) goes in a name only when the thing really is that; otherwise use the plain plural.
8. **Use the domain language.** `Invoice`, not `DataRecord`. The readers are programmers, so a technical name from the solution domain (a known pattern, algorithm or data structure) is usually the best choice when it fits. Use a name from the problem domain when there is no technical term for it. Use the terms in the project's glossary. `AGENTS.md` points to it, wherever it lives (`GLOSSARY.md`, `docs/glossary.md`). Without a pointer, look for a file with that name.
9. **Give names context.** Put related names together in a class, type, or function so a name still means something when it is used alone. Only when that is not possible, add the context to the name itself. Do not add context to a name that is already clear, or context the reader already has from the surrounding class or module.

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
2. Follow the best practice of the language. Use the words already in the code only when they are good names.
3. After you write, read every new or changed name against the rules and rename where needed. When you later find a better name for a name you added or touched, rename it.
4. When you touch code and see a wrong name in it, fix it: leave the code you touch cleaner than you found it. Fix wrong names right away, public names too (public types, methods, fields, properties): do not ask, apply the rules. Update every use of the renamed name in the repo in the same change. Do not change any other code you do not touch. Only when a rename would break code outside the repo (a published package, an external contract), leave the name and list it in your summary.
