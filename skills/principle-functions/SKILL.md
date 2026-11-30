---
name: principle-functions
description: Use when you write, review, or refactor code in any language and add or change a function or method. Checks every function you write or touch against basic rules so it is small, does one thing, and is easy to read.
---

Before you add a function, stop and check it against the rules below. Language best practice wins: how the language and its frameworks shape functions, errors, and async code. Existing code does not override it. Do not copy a bad function shape from the repo. Never invent a new convention.

Check the functions you add or change, and the functions in the code you touch (Workflow step 4). When the person asks you to check the functions in some code, fix the functions in that code the same way.

## Rules

1. **Small.** A function fits on one screen and reads top to bottom without scrolling. When it grows, split it. The block inside an `if`, `else` or loop is short, ideally one call to a function with a good name: that name documents what the block does. Keep nesting to one or two levels.
2. **Do one thing.** A function does one thing, does it well, and does only that. The test: a function that does one thing has no part left that you can extract into another function. If you can pull a part out and give it a name that is not a restatement of the function, it does more than one thing: extract it.
3. **One level of abstraction.** Every line in a function sits at the same level. Do not mix the big steps with low-level details: move the details into their own function. Mixed levels leave the reader unsure which line is a main step and which is a detail. Code reads top down like a narrative: put each function you add or change above the functions it calls, so the reader finds the next, lower level of abstraction right below it. Do not move a function you do not touch. Where the language or its conventions fix a different order, follow the language.
4. **Few arguments.** Zero, one, or two arguments. Three needs a good reason. More than that: group the arguments that belong together into a type with a good name. Reduce arguments by making objects out of them: arguments that always travel together are one concept that deserves its own type and name. Do this also with two or three arguments when they belong together. Every argument makes a function harder to read, to call in the right order, and to test. A function with one argument asks something about it, transforms it and returns the result, or changes the state of the object the function belongs to. No output arguments: do not write the result into an argument. The function name and its arguments read together as a verb and its nouns, and the name can make the order of the arguments clear. A variable list of arguments that are all treated the same counts as one argument.
5. **No flag arguments.** Passing a boolean into a function is bad practice. A boolean argument already shows the function does more than one thing: one thing when it is true and another when it is false, which breaks rule 2. Split it into two functions, each with a name that says what it does.
6. **No hidden side effects.** A function does what its name says and nothing else. When its name does not tell what it does, rename it, even when the name is short. It does not change state the caller does not expect.
7. **Command or query.** A function either changes something or answers something, not both. Returning the language's error or result type is part of the command, not a second answer.
8. **Handle errors the language's way.** Use its error mechanism (exceptions, result types, error values), in the shape that language uses. Do not invent a second error style or special return codes. Error handling is one thing: keep it apart from the main logic.
9. **No duplication.** When the same logic shows up twice in code you add, change or touch, pull it into one function. A copy outside that code: leave it and list it in your summary.

## Workflow

1. At each new function, ask: does it do one thing, and would a new teammate understand it without reading its body?
2. Follow the best practice of the language. Use the shapes already in the code only when they are good.
3. After you write, read every new or changed function against the rules and split or fix every function that breaks one. Do the split in the code; do not only report that it could be split. When a split creates new classes or types, give each its own file the way the language does it; do not put many classes or types in one file. A private type used only inside one file stays in that file. Models and other types used from more than one file get their own file. Give every new type and function the narrowest access the language offers (private, internal, public) that its callers can use. Do not narrow access that a published package or an external contract needs.
4. When you touch code and see a function that breaks a rule, fix it: leave the code you touch cleaner than you found it. Fix it right away, public functions too: do not ask, apply the rules and split where a rule says so. In the same change, update every caller in the repo. Do not change any other code you do not touch. Only when a change would break code outside the repo (a published package, an external contract), leave it and list it in your summary.
