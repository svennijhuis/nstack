# Test shape: from situations to readable tests

The technique says which cases. This file says how they look in code. Where the `tdd` skill speaks about seams, mocks or anti-patterns, follow it; this file adds what the situation list needs. Use the test framework and style the repo already has; where the language has an idiom for this (table-driven tests in Go, `parametrize` in pytest, `test.each` in Jest and Vitest, `[Theory]` in xUnit), use it.

## Rules

1. **One list, one table.** The situations of one technique for one behavior at one seam become one parametrised or table-driven test. Each row is one physical case. Do not copy the same test body once per situation. Rows that need a different setup or a different kind of check (a fault path that expects an error, a right path that expects a value) may be a second table.
2. **The id leads the row name.** Each row's name (or the test function's name, where the language allows no spaces: `test_f1_...`) starts with its situation id, then says the situation in words: `BVA-3 age 33 is on the discount boundary, gets the discount`. The test file says nothing about the technique in comments; a comment does not survive `comment-root-cause`. The ids carry the coverage, and the summary carries the plan.
3. **The expected value is a literal from the basis.** Write `22.50`, not `25 * 0.9` and not a value computed the way the code computes it. A test that recomputes its expectation passes by construction (`tdd`, tautological).
4. **Concrete values that can fail.** Every input is a concrete value: no random data, no current date. Pick values that expose a likely fault ([data.md](data.md): −200, not −1). When the result depends on the clock, pass a fixed date to the code through its interface or through the clock it already takes; an age is a date of birth relative to that fixed date.
5. **One invalid situation per row** (skill rule 3). A fault row asserts the error's type and what it says is wrong.
6. **Through the seam.** The test calls the public interface and checks the observable result. Mock only system boundaries (`tdd`). The setup reaches a start state through the interface where it can ([state.md](state.md)).
7. **Not possible stays out of the code.** A `not possible` situation has no row. It is in the summary with the reason.

## Examples

The basis: "a visitor aged 33 or older pays 10% less: €22.50 instead of €25.00. An age below 0 is refused." Technique: classes and boundaries, `average`. Classes: below 0 (refused), 0 to 32, 33 and older. Boundaries 0 and 33, 2-value each. Each boundary value is also its class's value, so no other value is needed.

TypeScript (Vitest or Jest):

```ts
describe("ticketPrice", () => {
  test.each([
    ["BVA-1 age 0 is the lowest valid age, pays full price", 0, 25.0],
    ["BVA-2 age 32 is below the discount boundary, pays full price", 32, 25.0],
    ["BVA-3 age 33 is on the discount boundary, gets the discount", 33, 22.5],
  ])("%s", (_situation, age, expected) => {
    expect(ticketPrice({ age })).toBe(expected);
  });

  test("F-1 age -1 is below the lowest valid age and is refused", () => {
    expect(() => ticketPrice({ age: -1 })).toThrow(InvalidAgeError);
    expect(() => ticketPrice({ age: -1 })).toThrow(/age/);
  });
});
```

Python (pytest):

```python
@pytest.mark.parametrize(
    "age, expected",
    [
        pytest.param(0, Decimal("25.00"), id="BVA-1 age 0 is the lowest valid age"),
        pytest.param(32, Decimal("25.00"), id="BVA-2 age 32 is below the discount boundary"),
        pytest.param(33, Decimal("22.50"), id="BVA-3 age 33 is on the discount boundary"),
    ],
)
def test_ticket_price(age, expected):
    assert ticket_price(age=age) == expected


def test_f1_age_below_zero_is_refused():
    with pytest.raises(InvalidAgeError, match="age"):
        ticket_price(age=-1)
```

Go:

```go
func TestTicketPrice(t *testing.T) {
	tests := []struct {
		name string
		age  int
		want Money
	}{
		{"BVA-1 age 0 is the lowest valid age", 0, Euros(2500)},
		{"BVA-2 age 32 is below the discount boundary", 32, Euros(2500)},
		{"BVA-3 age 33 is on the discount boundary", 33, Euros(2250)},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := TicketPrice(tt.age)
			if err != nil {
				t.Fatalf("TicketPrice(%d) returned error %v", tt.age, err)
			}
			if got != tt.want {
				t.Errorf("TicketPrice(%d) = %v, want %v", tt.age, got, tt.want)
			}
		})
	}
}

func TestF1_age_below_zero_is_refused(t *testing.T) {
	_, err := TicketPrice(-1)
	var invalid *InvalidAgeError
	if !errors.As(err, &invalid) {
		t.Fatalf("TicketPrice(-1) error = %v, want *InvalidAgeError", err)
	}
	if !strings.Contains(invalid.Error(), "age") {
		t.Errorf("TicketPrice(-1) error = %v, want it to mention age", invalid)
	}
}
```

A decision table becomes the same shape: one row per executable column, with the column id (`DT-9`), the concrete data of its conditions, and the literal result.
