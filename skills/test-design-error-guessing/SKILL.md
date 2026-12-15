---
name: test-design-error-guessing
description: Use when you write or review tests in source code and the basis is experience of fault-prone spots, after a coverage technique already owns its situations, or when no coverage technique fits. Coverage is none. The page gives no coverage type. It does not cover a specifiable set of situations (any coverage technique) and it does not cover exploratory testing. Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

Error guessing looks for faults the other techniques did not list: exceptions and difficult situations, from the experience of a tester, a user, or an administrator. The page gives it no coverage type and says it is not a replacement for a coverage technique. It also says the approach is a poor one when the system is already of good quality, because a guess then shows nothing about risk. TMAP prefers exploratory testing, which has no skill here. Do not turn a guess into a charter.

`test-design` chooses this technique only when no coverage row fits, or after that row's situations exist, for exceptions that row does not cover. When the risk is unknown, do not start here. Average means the coverage technique, not a pile of guesses.

## Rules

1. One test situation gets one test. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen. A guess that repeats a situation a coverage technique already owns is not a test.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it. The coverage technique owns the overlap.
4. Intensity limits the set. The page gives no light, average, or thorough coverage. Do not invent a thorough set of guesses. Keep the list to the weak spots below that are not already covered, and stop.
5. When `test-design` is checking the test design, report a guessed test that repeats a situation and a guessed test that names no fault. Do not write an extra test. Do not report a behavior as under-tested only because it has no guessed test.
6. The page says the tests are often undocumented, and that this makes a fault hard to rerun. In this repo the one test is the record: name the fault, the circumstances, and the predicted failure. Do not claim coverage.
7. Non-permitted input is a guess only when no syntactic test covers that attribute. An untried data combination is a guess only when no data combination test covers those items.

## Where to look

The page's weak spots, and no others you cannot tie to one of these:

- A rare situation in operation, in screen handling, or in a process.
- A fault during the handling of another fault, or an interrupted process.
- Non-permitted input, under rule 7.
- A combination of data, or a sequence of transactions, that no chosen technique covers.
- Claiming too much memory, disk, or network.
- A complex part, a part that changes often, or a part that often held faults before.

## Workflow

The page says these steps may happen before execution or during it, and that logical and physical cases are normally written only for a complex guess.

1. **Identify test situations.** List the weak spots that rules 2 and 7 still allow. Each spot is one situation. Done when each spot names the fault it tries to expose, and dropped spots name their owner.
2. **Create logical test cases.** For a complex spot, write the situation in one logical case. For a simple spot, the situation is the case. Done when each remaining spot has one case.
3. **Create physical test cases.** For a complex spot, write the concrete actions and the predicted failure. For a simple spot, the test `test-design` slices is this step. Done for the one spot being sliced.
4. **Establish the starting point.** Name a starting state only when the spot needs one. The page says this may emerge, and gives no further rule. Done when that state is named, or when the spot needs nothing stored.

`test-design` slices one spot at a time. Do not write a second test that fishes for the same fault.
