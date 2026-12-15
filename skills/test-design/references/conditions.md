# Conditions: decisions made of AND, OR and NOT

Use this when one or more decisions decide the result, and each decision is one or more conditions joined by AND, OR and NOT. There is one family of coverage types and three scopes. Choose the scope from the basis.

## Prepare the decision

1. One condition is singular and positive: `age >= 18`, not `not under 18` and not `age >= 18 and loan <= salary`. Split AND and OR into separate conditions.
2. Rewrite "when A, then B must also hold" (implication) as `(not A) or B` before you derive rows. After that, use only AND, OR and NOT.
3. Without brackets, AND goes before OR. Write the brackets.
4. A parameter with more than two classes (payment: direct debit, transfer, cash) is either split into true or false conditions, or given one column per class with the other conditions unchanged.
5. A combination that cannot exist (car age `< 2` and `>= 5`) is `not possible`. Keep it in the list, marked; it gets no test.

## Coverage types

`1` is true, `0` is false. Each row is a situation; its outcome comes from the basis.

| Coverage | Rule | Rows | Intensity |
| --- | --- | --- | --- |
| Condition/decision coverage | every condition true once and false once, and the decision true once and false once | usually 2 | `light` |
| Modified condition/decision coverage | every condition flips the decision once while the others stay neutral | usually conditions + 1 | `average` |
| Multiple condition coverage | every combination of true and false | 2 to the power of the conditions | `thorough` |

Do not use condition coverage alone or decision coverage alone: condition/decision coverage costs the same number of rows and gives both.

### Modified condition/decision coverage, step by step

1. Make a table with three columns: the decision, the outcome `1`, the outcome `0`.
2. Add one row per condition.
3. In each cell write as many dots as there are conditions.
4. Put the condition's own position on the diagonal: `1` in the `1` column, `0` in the `0` column.
5. Fill every other dot with the neutral value of the operator that joins it: `1` for AND, `0` for OR. A bracketed group takes the neutral value as a whole: for `(A or B) and C`, when C decides, `(A or B)` must be `1`; choose `1 0` or `0 1` so a duplicate row can be dropped.
6. Cross out duplicate rows. The rest are the situations.

Example: `(A or B) and C`, discount card or student card, and more than 4 tickets, gives €15.00 per ticket, else €17.50.

| (A or B) and C | 1 (€15.00) | 0 (€17.50) |
| --- | --- | --- |
| A: discount card | `1 0 1` | `0 0 1` |
| B: student card | `0 1 1` | `0 0 1` |
| C: more than 4 tickets | `0 1 1` | `1 0 0` |

Each cell is one situation, written as the values of A, B and C. C's `1` cell (`0 1 1`, the group made true with `0 1`) is the same as B's, and B's `0` cell (`0 0 1`) is the same as A's: cross both out. Situations: `101` → €15.00, `011` → €15.00, `001` → €17.50, `100` → €17.50. Four rows for three conditions.

## Scopes

### One rule (validation)

The basis is a set of validation rules: input is accepted or rejected because of a relationship between data (two fields, two screens, input and stored data). Test each rule on its own; do not chain rules into one path. A single condition has two situations: valid and invalid. A compound rule uses the coverage for the intensity. The expected result is acceptance, or the error the basis names. Check that the error message says what is wrong and how to fix it. Ids: `R1-1`, `R1-2`.

### One table (decision table)

The basis has conditions and results but no order of steps: a decision table, a calculation with rules, a pricing rule. Put all conditions and all results in one table; each column is a situation. At most five conditions per table: split a larger set into smaller tables. At `thorough`, multiple condition coverage is the combination of those tables over all decision points. At `light` and `average`, cover each table on its own, and each result at least once. Mark `X` where a result occurs; a column may have several results. Ids: `DT-1`.

### Flow (several decisions in sequence)

The basis is pseudo-code or a structured spec in which decisions follow each other; a case must run from the start to the end. If the basis is not yet in that shape, rewrite it into numbered decision points and paths; do not add a decision it does not contain.

1. Number the decision points `D1`, `D2`; derive the rows of each with the coverage for the intensity: `D1-1`, `D1-2`.
2. Before you combine, list the parameters that appear in more than one decision point. A row of one point can contradict a row of another (`age < 25` in D2 and `age >= 70` in D3); those two never go in one case.
3. Build cases from the start to the end. Each case takes one row at every decision point it passes. Add cases until every row is in a case. Two rows that need opposite values of the same parameter go in different cases.
4. With a flow of several decisions, also read [paths.md](paths.md) at `average` and `thorough` (rule 5 of the skill): paths find defects in sequences of steps that conditions miss.

## Boundaries inside conditions

A condition on an ordered value (`order >= 200`, `distance < 50`) also has a boundary. Use the values from [data.md](data.md) as the physical values of the rows you already have: `199` in a row where the condition is false, `200` in a row where it is true. Add a row only when no row can hold that value.

## Physical cases

Replace each `0` and `1` with concrete data. A data item that appears in several conditions gets one value per case. Derived data needs a real value (a distance needs an address at that distance). The expected result is the result the basis gives for that row, written as a literal.
