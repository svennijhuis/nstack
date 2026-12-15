# Data: classes, boundaries, fault paths, combinations

Use this when the behavior depends on the value of an input or output: its class, a range, whether it is valid, or how values of several inputs combine. In unit and component tests this is the most common case.

## Equivalence classes

1. Split the whole value range of each input into classes: sets of values for which the basis gives the same behavior. One rule of the basis, one class.
2. Add the classes the basis rejects: below the minimum, above the maximum, the wrong type, empty. Each is its own class with the error the basis names.
3. Classes apply to output too. Each distinct result the basis names needs at least one case that produces it.
4. Take one value per class (`EP-n`). A second value from the same class adds no check.
5. Pick a physical value that exposes a likely fault. For "a negative weight is rejected", use −200, not −1: if the code drops the minus sign, −200 is accepted as a normal weight and the test fails.

Example. Loans by age: under 18 refused, 18 to 55 standard, over 55 more expensive. Ages 16, 32 and 44 are a bad set: no case gets the expensive loan, and 44 checks nothing 32 did not. Classes: 0–17, 18–55, 56+, negative (error), not a number (error).

## Boundary values

Use boundaries where behavior changes between two ordered classes. Codes and types (a currency, a status) have no boundary: classes only.

| Variant | Values for the boundary "33 or older" | When |
| --- | --- | --- |
| 2-value | 32, 33 | `average`; also each boundary of a range with two boundaries |
| 3-value | 32, 33, 34 | `thorough` |
| 4-value | 31, 32, 33, 34 | `thorough`, on the boundary that matters most |

1. Write the boundary exactly as the basis does, including whether it is in or out (`[100, 300]`, `< 18`). A boundary the basis leaves vague is a question for the user, not a guess.
2. A range with two boundaries needs 2-value on each: weight 100 to 300 kg → 99, 100, 300, 301. The value 300 already checks for boundary 100 what 101 would.
3. A boundary can be another variable. For "the loan may not be higher than the salary", test loan = salary − 1, salary, salary + 1 with a concrete salary.
4. The smallest step comes from the type: 1 for whole kilograms, 0.001 for grams, one day for dates, one cent for money.
5. Boundaries apply to output: "at most 10 lines per page" → 9, 10, 11 lines.
6. A boundary value lands in a class. Use it as that class's value instead of adding one more case: 33 is the value for the class "33 or older".

Each boundary value is `BVA-n` and names the class it lands in.

## Fault paths

A rule that rejects input or refuses an action has one right path and one fault path per condition it checks.

1. Right path (`F-0`): every condition is met and the action happens. Once is enough; the variations of valid input belong to the other techniques.
2. Fault path (`F-n`): exactly one condition is not met, all others are valid. Check the specific error the basis names: the error type and what it says is wrong, not only "it fails".
3. Never put two invalid conditions in one test. For "age 18 or older and loan not above the salary", an applicant aged 16 asking for too much is refused for the age, and the salary check never runs. That check goes untested.

## Attribute checks

When the basis states what makes one field valid (a data dictionary, a schema, a form spec), go through these checks. Each check that applies is a class or boundary above; one that does not apply is no situation.

- Data type (number, text, date).
- Length: the maximum, and one more.
- Mandatory or optional: empty, and the default the basis names when it is left out.
- Domain: an enumeration (each value, and one outside it) or a range (its boundaries).
- Format: the pattern the basis states (a postcode, a date format), and forbidden or special characters.
- Selection: one value or several, and what happens with none or too many.

Try zero in every numeric field, unless zero is already one of the values above. Rank the checks by harm: at `light` keep the high-harm checks, at `average` high and medium, at `thorough` all.

## Combinations

Use this when the values of several inputs together change the result.

1. **Items.** List only the inputs whose value changes the behavior. Give each its classes (and boundary values as their own classes at `thorough`).
2. **Dependencies.** An item that matters only when another item is in a certain class hangs under that class (the airline criterion matters only when the search is by airline). A combination that cannot exist is `not possible` and gets no test.
3. **Level.** Choose by intensity:
   - `light`: every class of every item at least once, in as few cases as possible.
   - `average`: pairwise. Every pair of classes from any two items appears in at least one case. Use a pairwise tool or a published orthogonal array when there are more than three items. A cell whose number is higher than the class count is a free choice of class; do not delete that row.
   - `thorough`: all combinations of the items that matter most, and every class once for the others. All combinations of every item only when the product stays small (five items of three classes is 243 cases).
4. **Cases.** Each case picks one class per item (`DC-n`). Check every required combination appears once.
5. **Physical.** Replace each class with a value. When the function takes other fields than the items (a start and an end date for "duration"), write the fields it takes. The expected result also depends on the stored data and settings: name them in the test's setup.
