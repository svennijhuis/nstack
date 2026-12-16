# Data: classes, boundaries, fault paths, failures, combinations

Use this when the behavior depends on the value of an input or output: its class, a range, whether it is valid, or how values of several inputs combine, or when it calls something that can fail. In unit and component tests this is the most common case.

## Equivalence classes

1. Split the whole value range of each input into classes: sets of values for which the basis gives the same behavior. One rule of the basis, one class.
2. Add the classes the basis rejects: below the minimum, above the maximum, the wrong type, empty. Each is its own class with the error the basis names.
3. Classes apply to output too. Each distinct result the basis names needs at least one case that produces it.
4. Take one value per class (`EP-n`). A second value from the same class adds no check.
5. Pick a physical value that exposes a likely fault. For "a negative weight is rejected", use −200, not −1: if the code drops the minus sign, −200 is accepted as a normal weight and the test fails.

Example. Loans by age: under 18 refused, 18 to 55 standard, over 55 more expensive. Ages 16, 32 and 44 are a bad set: no case gets the expensive loan, and 44 checks nothing 32 did not. Classes: 0 to 17, 18 to 55, 56+, negative (error), not a number (error).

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
2. Fault path (`F-n`): exactly one condition is not met, all others are valid (skill rule 3). For "age 18 or older and loan not above the salary", an applicant aged 16 asking for too much is refused for the age, and the salary check never runs. Check the specific error the basis names: the error type and what it says is wrong.

## Failures of what the code calls

Use this when the behavior calls something that can fail: the file system, the network, a database, a third-party API, a parser. Each way that call can fail is a fault path (`F-n`), numbered on from the input fault paths. Call-failure paths follow the Failures bullets, not the input-fault line that includes every intensity. The basis says what the caller sees for each failure; when it does not, ask (skill rule 1).

| Boundary | Failure kinds |
| --- | --- |
| network or HTTP | cannot connect, timeout, refused (401/403), not found (404): a lookup expects the absent value; a command on that id expects the error the basis names, rate limited (429), server error (5xx), a reply in the wrong format, a reply with a missing or wrong-typed field |
| file system | not found: a lookup expects the absent value; a command on that id expects the error the basis names, no permission, already exists, disk full or partial write, content in the wrong format |
| database | cannot connect, timeout, unique or foreign-key violation, the row is not there: a lookup expects the absent value; a command on that id expects the error the basis names, a lost update from two writers |
| parser or decoder | empty input, malformed input, right syntax with the wrong shape (a list where an object is expected), a missing required field |
| third-party library or queue | each error its documentation names for the call |

- `light`: each failure the basis names.
- `average`: also each failure kind in the boundary's row that can happen at this call. A kind that cannot happen there (no auth on the endpoint) is `not possible`.
- `thorough`: also a failure during the cleanup or the retry of another failure. Retries are boundaries: with N retries, fail N times (it gives up) and fail N−1 times then succeed (it recovers).

Force each failure with a stub or fake at the system boundary (`tdd`, mocking), never inside the code under test. When a stub needs a new abstraction, a broad harness, or production-only state, do not add one. Use the closest check principle-error-handling rule 3 allows, and name that check in the summary. The expected result is what the caller sees. A lookup that finds nothing expects the absent value (principle-error-handling rules 6 and 7), not an error type. Any other failure expects the error type and its message or cause, a retry, a fallback, and the state left behind (nothing half written). `principle-error-handling` decides how the code handles a failure; this list decides which failures get a test.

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
