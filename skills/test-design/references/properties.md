# Properties: invariants that hold for every valid input

Use this when the basis states a rule that must hold for every valid input of a function that returns a value: a round-trip, doing the same action twice, a domain rule, a match with a named oracle, or an order. The other techniques pick example values. A property tries many generated values of that same rule.

A property adds to the example tests of the main technique (skill rule 5). It does not replace a class, a boundary, a fault path, or a decision row. A property that only restates one example already in the list adds nothing (skill rule 2).

## When to use it

- The function returns a value, and any I/O it needs is already behind a seam.
- The basis states an invariant a reviewer can check without reading the code: `decode(encode(x))` equals `x`, applying a normalizer twice equals applying it once, a balance never goes below zero.
- One chosen example cannot cover the input space: strings, lists, money amounts, dates.

## When to skip it

- The basis names only examples, with no invariant. Keep the example tests.
- The function talks to a database or the network. Use the main technique, and [integration.md](integration.md) for the seam.
- The function reads the clock. Keep example tests with a fixed clock ([test-shape.md](test-shape.md) rule 4). Do not write a property that reads the current time.
- The only check would recompute the result the way the code does (skill rule 1, [test-shape.md](test-shape.md) rule 3). An oracle is allowed only when the basis names that oracle.
- The repo has no test setup (skill rule 7). List the invariant in the summary and write no property test.
- The language has no property library the repo already uses, and adding one is a new dependency the user did not ask for. Same as the line above.

## Situations

Each invariant the basis states is one situation. Ids: `PB-1`, `PB-2`.

| Intensity | Situations |
| --- | --- |
| `light` | none, unless the invariant is the behavior under test |
| `average` | one property per invariant the basis states |
| `thorough` | the `average` list; when a generated case fails, keep the shrunk input as a named example test with the same id |

The generator covers the valid class of the basis. Invalid input stays a fault path of [data.md](data.md), one invalid situation per test (skill rule 3).

## Patterns

Pick the pattern the basis states. One invariant, one property.

1. **Round-trip.** Encode then decode, or write then read, and the value is the one you started with. Use this for serializers, parsers, mappers, and ids that are formatted and parsed.
2. **Idempotency.** Doing the action twice gives the same result as doing it once: a normalizer, a dedupe, a clamp, a retry of a command the basis says is safe to repeat.
3. **Domain invariant.** A rule that must stay true after the function runs: a total or a balance never negative, a quantity never above stock, a percentage between 0 and 100, a collection that still holds every original item.
4. **Oracle.** The result matches a slower, older, or simpler implementation the basis names as the reference.
5. **Monotonicity or ordering.** Raising an input never lowers the result when the basis says so; a sort stays ordered; a merge keeps the order the basis names.

## Shape

- The test name starts with the situation id, then the invariant in words.
- The check is the invariant from the basis, written as a literal or as a comparison the basis states. Do not rebuild the expected value with the same steps as the code.
- Generated values are allowed in a property test. Example tests of the other techniques keep concrete values ([test-shape.md](test-shape.md) rule 4).
- Pin a seed when the library allows it, so a failure replays. For CsCheck, pin only a seed the library printed (12 to 17 characters). When a run fails, put the seed and the shrunk input in the summary.
- One property per situation. Do not fold two invariants into one property: a failure would not say which rule broke.
- Use the property library the repo already has. When it has none, list the invariant in the summary and write no property test, unless the user asked to add one.

## TypeScript: fast-check

Basis: "every amount in whole cents from 0 formats to a string that parses back to the same amount."

```ts
import * as fc from "fast-check";
import { expect, test } from "vitest";
import { formatCents, parseCents } from "./money";

test("PB-1 parse(format(amount)) equals amount", async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 0, max: 100_000_000 }), (cents) => {
      expect(parseCents(formatCents(cents))).toBe(cents);
    }),
    { seed: 20261219 },
  );
});
```

## C#: FsCheck

Basis: "after any sequence of deposits and withdrawals that the account accepts, the balance is never negative."

```csharp
using FsCheck;
using FsCheck.Xunit;

public class AccountProperties
{
    [Property]
    public bool PB1_BalanceNeverNegative(PositiveInt[] deposits, PositiveInt[] withdrawals)
    {
        var account = Account.Open(0);
        foreach (var deposit in deposits)
        {
            account.Deposit(deposit.Get);
        }
        foreach (var withdrawal in withdrawals)
        {
            account.TryWithdraw(withdrawal.Get);
        }
        return account.Balance >= 0;
    }
}
```

## C#: CsCheck

Basis: "normalizing a slug twice gives the same slug as normalizing it once."

```csharp
using CsCheck;
using Xunit;

public class SlugProperties
{
    [Fact]
    public void PB2_NormalizeIsIdempotent()
    {
        Gen.String.Sample(text =>
        {
            var once = Slug.Normalize(text);
            var twice = Slug.Normalize(once);
            return twice == once;
        });
    }
}
```

On failure, copy the printed seed into `seed:`. A CsCheck seed is 12 to 17 characters.

Use FsCheck when the repo already runs it with `[Property]`. Use CsCheck when the repo already runs `Sample` inside an ordinary test. Do not add both.

## Python: Hypothesis

Basis: "ranking by score never puts a lower score before a higher one."

```python
from hypothesis import given, strategies as st

from ranking import rank_by_score

@given(st.lists(st.tuples(st.text(min_size=1), st.integers(min_value=0, max_value=100))))
def test_pb3_rank_puts_higher_scores_first(rows):
    ranked = rank_by_score(rows)
    scores = [score for _name, score in ranked]
    assert scores == sorted(scores, reverse=True)
```

Hypothesis stores a failing example and replays it on the next run. Keep that stored example; it is the shrunk case of `thorough`.
