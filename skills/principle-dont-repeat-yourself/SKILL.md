---
name: principle-dont-repeat-yourself
description: Use when you write, review, or refactor code in any language. Finds duplicated code and duplicated knowledge in the code you add, change or touch and removes it, so every piece of knowledge has one single place.
---

Duplication is the root of most evil in software. Every copy is one more place to read, to change and to get wrong: a fix lands in one copy and misses the others, and the copies drift apart. Before you add code, stop and check it against the rules below. Language best practice wins: how the language and its frameworks share code (functions, types, modules, generics, interfaces). Existing code does not override it. Do not copy duplication from the repo. Never invent a new convention.

Check the code you add or change, and the code you touch (Workflow step 4). When the person asks you to check some code for duplication, fix the duplication in that code the same way.

## Rules

1. **One single place.** Every piece of knowledge has one single, authoritative place in the code: a rule, a calculation, a constant, a format, a mapping, a decision. Every other place uses that one place. When the knowledge changes, you change one place and nothing else.
2. **Never write a copy.** Before you write code, search the repo for code that already does it. When it exists, use it. When it almost fits, change the existing code so it fits both uses. Never copy code and change it a little.
3. **Recognize every kind of duplication.** Duplication is not only identical text. Treat each of these as duplication:
   1. Identical code: the same lines in more than one place.
   2. Near-identical code: the same lines with small differences, such as another value, another name, or one line more or less.
   3. The same algorithm or structure with different data: the same steps in the same order on other values or other types.
   4. Repeated conditionals: the same `if` chain, `switch` or match on the same type, value or kind in more than one place.
   5. Repeated knowledge: the same business rule, limit, format, validation or mapping written in more than one place, even when the code looks different.
   6. Parallel structures: two or more lists, types, tables or files that must change together, so adding to one means adding to the others.
4. **Remove it, do not report it.** Remove every duplication the rules find in the code you add, change or touch. Do it in the code; do not only report that it could be removed.
5. **Remove it the right way.** Pick the way that fits the kind of duplication:
   1. Identical or near-identical code: extract one function. The differences become its arguments.
   2. The same algorithm on different data or types: extract one function or type that takes the data or type as an argument, the way the language does it.
   3. Data or behavior that travels together in several places: extract a type that owns it.
   4. Shared logic in several classes or modules: move it to the one owner it belongs to and let the others call it.
   5. Repeated conditionals on the same type or kind: decide in one place. Replace the repeated `switch` or `if` chains with one place that maps the kind to its behavior, the way the language does it (polymorphism, a lookup, one function).
   6. Repeated knowledge: put the rule, limit, format or mapping in one named place and let every use refer to it.
   7. Parallel structures: generate the others from one source, or merge them into one structure.
6. **Same knowledge, not same text.** Merge code because it means the same thing, so it must change together. Two pieces of code that look alike but stand for different knowledge that changes for different reasons are not duplication: keep them apart and give each a name that shows the difference.
7. **Keep tests passing.** Remove duplication in small steps and run the tests after each step. Every step leaves the tests passing. When a step breaks a test, fix the step before the next one.

## How this works with other skills

`principle-functions` decides the shape of the functions you extract, and `principle-naming` decides their names. Follow both for every function, type and name this skill creates. `principle-functions` rule 9 and this skill agree on scope: duplication in code you add, change or touch is removed; a copy outside that code is left and listed in your summary. When the same thing is done in more than one way across the repo, `align-code` picks one way and aligns the code.

## Workflow

1. Before you write new code, search the repo for code that already does the same thing or holds the same knowledge. Use it or extend it.
2. Follow the best practice of the language. Use the shared code already in the repo only when it is good.
3. After you write, read every new or changed piece of code against rule 3 and remove every duplication it finds, one step at a time, with the tests passing after each step.
4. When you touch code and see duplication in it, remove it: leave the code you touch cleaner than you found it. Remove it right away, public code too: do not ask. In the same change, update every caller in the repo. When the duplication in the code you touch also has copies outside it, leave those copies and list each one in your summary. Do not change any other code you do not touch. Only when a change would break code outside the repo (a published package, an external contract), leave it and list it in your summary.
5. End with a summary that lists what you merged and where the one place now is, and what you left with the file, the reason and the place it should move to.
