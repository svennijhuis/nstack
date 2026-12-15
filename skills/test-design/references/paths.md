# Paths: flows of steps, in code or in a process

Use this when the behavior is a flow: steps, decision points between them, and maybe loops. The same procedure works on a function's control flow (TMAP calls it the algorithm test) and on a business process (the process cycle test). Paths cover which ways the flow can go and in which order. They do not cover how a compound decision is made: for that, also read [conditions.md](conditions.md) (skill rule 5).

## Draw the flow

1. Reduce the basis to a start, an end, decision points and the lines between them. Remove everything else. When the basis is a process description without a diagram, draw it from the decisions it states; do not add one.
2. A path is a line from the start to the first decision point, from one decision point to the next, or from the last decision point to the end. Number the paths `1, 2, 3`. Letter the decision points `A, B, C`.
3. For each decision point, list the incoming paths and the outgoing paths.

## Test depth level

Level N means every combination of N consecutive paths is in some case. A higher level includes the lower ones.

| Intensity | Level | Situations |
| --- | --- | --- |
| `light` | 1 | every path once |
| `average` | 2 | at each decision point, every incoming path with every outgoing path (`L2-n`: `1-3`, `5-2`) |
| `thorough` | 3 | every level-2 combination extended by each path that can follow it (`L3-n`: `1-3-5`). An end path that cannot be extended stays as it is. |

Example of why level 2 matters: in an order flow, cancelling a book (path 5) and then going back to the same order (path 2) keeps a discount that should be gone. Covering each path once passes; only the combination `5-2` fails.

## Loops

A loop is a path that goes back to an earlier decision point. Cover it zero times, one time, and many times (two or more): at `light`, zero and one; at `average` and `thorough`, all three.

## Cases

1. A case runs from the start to the end. Write it as its sequence of paths: `1-3-5-2-4-6`.
2. Build cases until every situation is in a case. Either walk the flow and cross off what each case covers, or chain the combinations like dominoes: one that ends with path 3 is followed by one that starts with path 3.
3. Prefer more short cases over few long ones (skill rule 6). When a short case fails, the cause is easy to find.
4. Physical case: the input that makes the flow take exactly those paths, and the expected result the basis names for that run. For a business process with several roles, the case lists the actions in order and who does each.

## Code coverage tools

Do not design tests to raise a statement or branch percentage. In review, a branch the repo's coverage tool reports as never run is a signal: a situation missing from the list, or code the basis does not ask for.
