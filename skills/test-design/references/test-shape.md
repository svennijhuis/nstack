# Test shape: from situations to readable tests

The technique says which cases. This file says how they look in code. Where the `tdd` skill speaks about seams, mocks or anti-patterns, follow it; this file adds what the situation list needs. Use the test framework and style the repo already has; where the language has an idiom for this (table-driven tests in Go, `parametrize` in pytest, `test.each` in Jest and Vitest, `[Theory]` in xUnit), use it.

## Rules

1. **One list, one table.** The situations of one technique for one behavior at one seam become one parametrised or table-driven test. Each row is one physical case. Do not copy the same test body once per situation. Rows that need a different setup or a different kind of check (a fault path that expects an error, a right path that expects a value) may be a second table.
2. **The id leads the row name.** Each row's name (or the test function's name, where the language allows no spaces: `test_f1_...`) starts with its situation id, then says the situation in words: `BVA-3 age 33 is on the discount boundary, gets the discount`. The test file says nothing about the technique in comments; a comment does not survive `comment-root-cause`. The ids carry the coverage, and the summary carries the plan.
3. **The expected value is a literal from the basis.** Write `22.50`, not `25 * 0.9` and not a value computed the way the code computes it. A test that recomputes its expectation passes by construction (`tdd`, tautological).
4. **Concrete values that can fail.** Every input is a concrete value: no random data, no current date. A property test from [properties.md](properties.md) uses generated values instead. Pick values that expose a likely fault ([data.md](data.md): −200, not −1). When the result depends on the clock, pass a fixed date to the code through its interface or through the clock it already takes; an age is a date of birth relative to that fixed date.
5. **One invalid situation per row** (skill rule 3). A fault row asserts the error's type and what it says is wrong.
6. **Through the seam.** The test calls the public interface and checks the observable result. A database, cache, queue, or other service runs in a throwaway container, not a mock ([containers.md](containers.md)). Mock only a boundary no container can stand in for, or a call failure a container cannot produce on demand: cannot connect, timeout, refused, rate limited ([containers.md](containers.md); `tdd`). A unique or foreign-key violation, a missing row, and a lost update run against the container. The setup reaches a start state through the interface where it can ([state.md](state.md)).
7. **Not possible stays out of the code.** A `not possible` situation has no row. It is in the summary with the reason.

## Example

Basis: "a visitor aged 33 or older pays €22.50 instead of €25.00; an age below 0 is refused." Data, `average`: boundaries 0 and 33, 2-value each; each boundary value is also its class's value.

```ts
test.each([
  ["BVA-1 age 0 is the lowest valid age, pays full price", 0, 25.00],
  ["BVA-2 age 32 is below the discount boundary, pays full price", 32, 25.00],
  ["BVA-3 age 33 is on the discount boundary, gets the discount", 33, 22.50],
])("%s", (_situation, age, expected) => {
  expect(ticketPrice({ age })).toBe(expected);
});

test("F-1 age -1 is below the lowest valid age and is refused", () => {
  expect(() => ticketPrice({ age: -1 })).toThrow(InvalidAgeError);
  expect(() => ticketPrice({ age: -1 })).toThrow(/age/);
});
```

The same shape in any language: one table per list, the id first in each row name, literal expected values, the fault path on its own. A decision table becomes one row per executable column (`DT-9`), with the concrete data of its conditions and the literal result.
