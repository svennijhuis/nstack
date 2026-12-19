# Properties: invariants that hold for every valid input

Use this when the basis states a rule that must hold for every valid input of a function that returns a value: a round-trip, doing the same action twice, a domain rule, a match with a named oracle, or an order. The other techniques pick example values. A property tries many generated values of that one rule.

A property adds to the example tests of the other techniques. It does not replace a class, a boundary, a fault path, or a decision row. A property that only restates an example already in the list adds nothing (skill rule 2).

## When to skip it

- The basis names only examples, with no invariant. Keep the example tests.
- The function talks to a database, a queue, or another service. Use the main technique, at the seam [containers.md](containers.md) chooses.
- The function reads the current time itself. Keep example tests with a fixed clock ([test-shape.md](test-shape.md) rule 4).
- The only check would recompute the result the way the code does (skill rule 1, [test-shape.md](test-shape.md) rule 3). An oracle is allowed only when the basis names it.
- The repo has no test setup (skill rule 7), or no property library and the user did not ask to add one. List the invariant in the summary and write no property test.

## Situations

Each invariant the basis states is one situation: `PB-1`, `PB-2`. The skill's Intensity table and rule 5 say when they are in the list.

The generator covers the valid classes of the basis. Invalid input stays a fault path of [data.md](data.md), one invalid situation per test (skill rule 3).

## Patterns

Pick the pattern the basis states. One invariant, one property.

1. **Round-trip.** Encode then decode, or write then read, and the value is the one you started with: serializers, parsers, mappers, ids that are formatted and parsed.
2. **Idempotency.** Doing the action twice gives the same result as doing it once: a normalizer, a dedupe, a clamp.
3. **Domain rule.** A rule that stays true after the function runs: a total never negative, a percentage between 0 and 100, a collection that still holds every original item.
4. **Oracle.** The result matches a slower, older, or simpler implementation the basis names as the reference.
5. **Order.** Raising an input never lowers the result when the basis says so; a sort stays ordered.

## Shape

- The test name starts with the situation id, then the invariant in words.
- The check is the invariant from the basis. Do not rebuild the expected value with the same steps as the code.
- One property per situation. Two invariants in one property hide which rule broke.
- Use the property library the repo already has, in the repo's test runner.
- When a run fails, the library prints a seed and the shrunk input. Put both in the summary. At `thorough`, keep the shrunk input as a named example test with the same id.

## Examples

TypeScript, fast-check. Basis: "every amount in whole cents from 0 formats to a string that parses back to the same amount."

```ts
import * as fc from "fast-check";
import { expect, test } from "vitest";
import { formatCents, parseCents } from "./money";

test("PB-1 parse(format(amount)) equals amount", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 100_000_000 }), (cents) => {
      expect(parseCents(formatCents(cents))).toBe(cents);
    }),
  );
});
```

C#, CsCheck with xUnit. Basis: "normalizing a slug twice gives the same slug as normalizing it once."

```csharp
using CsCheck;
using Xunit;

public class SlugProperties
{
    [Fact]
    public void PB1_NormalizeTwiceEqualsOnce()
    {
        Gen.String.Sample(text =>
        {
            var once = Slug.Normalize(text);
            return Slug.Normalize(once) == once;
        });
    }
}
```

Python, Hypothesis. Basis: "ranking by score never puts a lower score before a higher one."

```python
from hypothesis import given, strategies as st

from ranking import rank_by_score


@given(st.lists(st.tuples(st.text(min_size=1), st.integers(min_value=0, max_value=100))))
def test_pb1_rank_never_puts_a_lower_score_first(rows):
    scores = [score for _name, score in rank_by_score(rows)]
    assert all(higher >= lower for higher, lower in zip(scores, scores[1:]))
```

With another library (FsCheck, jqwik, proptest), write the same invariant in its API.
