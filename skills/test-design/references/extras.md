# Extras: what the techniques do not think of

The techniques cover what the basis states. Experience finds what it forgot. After the planned list, at `average` and `thorough`, go through this list for the behavior under test. Add a spot only when it adds a check no listed situation makes (skill rule 2), and only when the basis, or the user, can say what the right result is. A spot whose right result nobody can say is a question for the user, not a test. Ids: `X-n`. Extras give no coverage; do not claim one.

## Values

- **Numbers:** zero, negative, a decimal where a whole number is expected, the largest and smallest value of the type, one past each, not a number, empty.
- **Text:** one character, many, exactly the maximum length, one more, accented and non-Latin letters (ä, ç, ñ, 漢), emoji, quotes and other special characters, only spaces, empty.
- **Dates and times:** today, yesterday, tomorrow, 29 February in a leap year and in another year, the last day of a month and of a year, a daylight saving change, another time zone, 00:00, 24:00, a century back and ahead.
- **Collections:** none, one, many, too many, duplicates, an unexpected order.

## Sequences

- The same action twice in a row (a double submit, a retry after a timeout).
- Change, cancel, change again, cancel again.
- An action interrupted halfway, then started again.
- A process run backwards, or a step skipped.
- A failure while another failure is being handled.
- Two callers at the same time on the same entity, when the code allows it.

## Places

- A part that is complex, that changes often, or that held defects before (the repo's history shows it).
- Resource limits the basis names: a large input, a slow or failing boundary.

Do not repeat a spot that a chosen technique already covers: an invalid value already in the fault paths, a combination already in the pairwise set.
