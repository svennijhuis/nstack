---
name: principle-functions
description: Use when you write, review, or refactor code in any language and add or change a function or method. Checks every function you write or touch against strict rules so it is small, does one thing, and is easy to read.
---

Every function is small, does one thing, and reads without a double take. Language best practice wins over the habits of the repo: how the language and its frameworks shape functions, errors and async code; never copy a bad function shape, never invent a convention. Check and fix the functions you add, change or touch, and any code the person asks you to check.

## Rules

1. **Small.** A function fits on one screen. The block inside an `if`, `else` or loop is short, ideally one call to a function whose name says what the block does. Nesting stays at one or two levels.
2. **One thing.** A function does one thing, does it well and does only that. A function that does one thing has no side effects and does nothing hidden (rule 6). If you can extract a part and give it a name that is not a restatement of the function, the function does more than one thing: extract it.
3. **One level of abstraction.** Every line sits at the same level; move details into their own function. Put each function you add or change above the functions it calls, so the code reads top down. Do not move functions you do not touch. Where the language fixes another order, follow the language.
4. **Few arguments.** Zero is best, then one, then two. Three needs a strong reason. Never more. A variable argument list counts as one argument. Arguments that travel together become one named type, also at two or three. A one-argument function asks about it, transforms it and returns the result, or changes the state of its own object. Never use output arguments. The name and its arguments read as a verb and its nouns, and the name makes the order of the arguments clear. Anything that makes the reader check the signature is a double take: rename or regroup until it is gone.
5. **No flag arguments.** Passing a boolean into a function is bad practice: it shows the function does more than one thing. Split it into two functions whose names say what each does.
6. **No side effects.** A side effect is anything the name does not promise or a change of state the caller does not expect; the change a command's name promises is not one. Never hide work in a function. When its name does not tell what it does, rename it, even when the name is short.
7. **Do or answer, not both.** A function should either do something or answer something, not both. It either changes the state of an object or returns information about that object. Doing both is confusing. Returning the language's error or result type is part of the command, not a second answer.
8. **Errors the language's way.** Use the language's own error mechanism (exceptions, result or option types, error values); never a second style or special return codes. Error handling is one thing: never mix error processing with normal processing. Passing an error up with the language's own idiom is part of the main path (rule 7); responding to an error is error processing. Where the language uses exceptions, a function that handles errors does nothing else: the try body and each catch body get their own functions, try is the first statement, and nothing comes after catch or finally. Where the language returns errors as values, the response to an error goes in its own function.
9. **No duplication.** The same logic twice in code you add, change or touch: pull it into one function. A copy outside that code: leave it.
10. **One entry, one exit.** Most of the time a function has one entry and one exit. Never jump out of the middle of a long function. A small function returns early only when that is clearer.

## Workflow

1. At each new function, ask: does it do one thing, and would a new teammate understand it without reading its body?
2. After you write, check every new or changed function against the rules and split or fix it in the code; never only report. Each new class or type gets its own file, named and placed the way the language does it. A private type used only inside one file may stay there. Models and other shared types never share a file. Give every new type and function the narrowest access the language offers (private, internal, public) that its callers need; keep the access a published package or external contract needs.
3. Leave the code you touch cleaner than you found it: fix every function in it that breaks a rule right away, public ones too, without asking, and update every caller in the repo in the same change. Leave other code alone. A change that would break code outside the repo (a published package, an external contract): leave it and list it in your summary.
4. Refine in steps: the first draft may be long; then split out functions, change names, remove duplication, shrink and reorder the functions, and break out whole classes. Run the tests after every step and keep them passing. No tests: do not add a framework; run the checks the repo has and say in your summary that no tests ran.
