---
name: test-techniques-data-combination
description: Data combination steps. Read this file only after test-design chooses data combination. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the behavior changes because values of data items combine. A spec, a manual, or domain knowledge can be the basis.

Equivalence class, boundary value analysis, and pairwise are defined in `test-design`. Light: every class at least once, and one fully combined pair only when that is how a class gets used. Average: pairwise. Thorough: all combinations when you can list them. When the product of the class counts is large, use n-wise for three items and still use every other class once. The page's example of a large product is five items with three classes each, 243 cases. Produce one thorough list, not two.

## Rules

1. Include a data item only when its value changes the behavior.
2. Hang a dependent item under the class that activates it. An impossible combination has no physical case.
3. Apply boundary value analysis from `test-design` before you combine. The boundary and the nearest value on each side are their own classes. Do not also leave that edge inside the wider class.
4. The predicted result comes from the basis and from the stored data named in the starting point.

## Steps

1. **Identify test situations.** List the items, the classes, and the dependencies. Draw a tree: classes under each item, a dependent item under the class that activates it. Mark which items this intensity combines in full. Done when the tree and that mark are written.
2. **Create logical test cases.** Each case picks one class for each item and respects dependencies. The set meets the intensity above and nothing past it. Done when every required combination appears at least once, and impossible cases are marked and not tested.
3. **Create physical test cases.** For one logical case, replace each class with a concrete value. When the function's fields are not the tree's terms, write the fields the function takes. Write the predicted result. Done when that case has those values.
4. **Establish the starting point.** Name the stored data and the settings the predicted result depends on. The page gives no further rule. Done when that data is named, or when the case depends on no stored data.
