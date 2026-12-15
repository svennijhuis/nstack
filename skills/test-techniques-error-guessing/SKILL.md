---
name: test-techniques-error-guessing
description: Error guessing steps. Read this file only after test-design chooses error guessing. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when no other technique fits, or when the user wants an exception that the chosen technique does not check. This technique has no coverage. A guess shows nothing about risk when the system is already of good quality.

Exploratory testing has no file here. Do not write a charter for a guess.

## Rules

1. Do not invent a light, average, or thorough set. List only spots from the list below.
2. The test records the fault, the circumstances, and the predicted failure. Do not claim a coverage type.
3. Non-permitted input is a spot only when the syntactic test does not cover that attribute. An untried combination of data is a spot only when the data combination test does not cover those items.
4. Write a logical case and a physical case only for a complex spot. A simple spot's situation is its case.

Spots, and no others:

- A rare situation in operation, in screen handling, or in a process.
- A fault during the handling of another fault, or an interrupted process.
- Non-permitted input, under rule 3.
- A combination of data, or a sequence of transactions, that no chosen technique covers.
- Claiming too much memory, disk, or network.
- A complex part, a part that changes often, or a part that often held faults before.

## Steps

1. **Identify test situations.** List the spots that rule 3 still allows. Each spot names the fault it tries to expose. Done when that list is written.
2. **Create logical test cases.** For a complex spot, write one logical case. For a simple spot, the situation is the case. Done when each spot has a case.
3. **Create physical test cases.** For one complex spot, write the concrete actions and the predicted failure. For one simple spot, the situation is enough. Done when the spot being written has those actions, or is simple and already named.
4. **Establish the starting point.** Name a starting state only when the spot needs one. The page gives no further rule. Done when that state is named, or when the spot needs nothing stored.
