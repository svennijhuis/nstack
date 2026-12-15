---
name: test-design-data-combination
description: Use when you write or review tests in source code and the test basis is data items whose values combine to change behavior, including a thin spec or domain knowledge. Coverage at thorough intensity is n-wise or all combinations, at average is pairwise, and at light is one or some data pairs, with every class used at least once. Boundary value analysis adds a boundary as its own class. It does not cover conditions of a decision (decision table test) or the value domain of one attribute (syntactic test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The data combination test covers functionality, in detail or overall, by combining equivalence classes of data items. No special document is required. A spec, a manual, or domain knowledge can be the basis. A condition of one decision is the decision table test. The value domain of one attribute is the syntactic test.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. Light and average use the reduced coverage in Coverage. Do not produce both an n-wise set and an all-combinations set.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. A data item belongs in the set only when its value changes the behavior. An item the function stores but does not branch on does not.
7. One equivalence class is a set of values the basis treats the same. Values the basis treats differently are different classes. A value the basis rejects is its own class.
8. A dependency stays in the tree: some items matter only when another item is in a certain class. A combination the dependency makes impossible has no physical case and no test.
9. The predicted result comes from the basis and from the stored data of the starting point, not from running the code.

## Coverage

| Intensity | What the cases must cover |
| --- | --- |
| Light | Every class at least once. Fully combine none or one pair, or a few pairs when one pair cannot use every class. Not pairwise. |
| Average | Pairwise. Every pair of classes from two items appears in at least one case. Not every combination of three or more items. |
| Thorough | All combinations when that set is the point of the test. When the product of the class counts is large (the page shows five items with three classes each, 243 cases, as the set teams usually cut), use n-wise: every combination of three items, and every class of the other items at least once. |

The overview's data row is the same three levels: one or some pairs, pairwise, n-wise or all combinations. The page's own depth tip (one pair, then pairs up to pairwise, then that depth plus boundary value analysis) is the reason boundary value analysis sits inside this technique. It does not add a second list of cases.

Boundary value analysis: for an ordered item, make the boundary and the nearest value on each side their own classes before you combine. Do not also test that edge again as a member of the wider class.

## Workflow

1. **Identify test situations.** List the items, the classes, and the dependencies. Draw them as a tree: items grouped, classes under each item, a dependent item under the class that activates it. Mark the items that are combined in full at this intensity. Done when the tree and the coverage choice are written.
2. **Create logical test cases.** Each case picks one class for each item, respecting dependencies. Together the cases meet Coverage and nothing past it. Every required pair, triple, or full combination appears at least once. Do not add a case that covers only combinations already covered. A class that is not part of a required combination still appears once. Done when that set is written and impossible cases are marked, not tested.
3. **Create physical test cases.** Replace each class with a concrete value. If the function's input is not the tree's term (a duration in the tree, a start and an end in the function), write the input the function actually takes. Write the predicted result. Done for the one case `test-design` is slicing.
4. **Establish the starting point.** Name the stored data and the system settings the predicted result depends on. The page has no further general rule. Done when that data is named, or when the case depends on no stored data.

Do not write every physical case before the first test. `test-design` slices one logical case at a time.
