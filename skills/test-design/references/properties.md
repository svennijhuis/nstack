# Properties: rules that hold for every valid input

Use this when the basis states a rule that holds for every valid input of a function. The other techniques pick example values; a property checks the rule on many generated ones. It adds to those examples and replaces no class, boundary, fault path or decision row.

Each rule the basis states is one situation, `PB-n`, and one test:

- **Round-trip:** encode then decode gives back the value you started with.
- **Idempotency:** doing it twice gives the same result as doing it once.
- **Domain rule:** something stays true of every result (a total is never negative, no item is lost).
- **Oracle:** the result matches a reference implementation the basis names.
- **Order:** a higher input never gives a lower result.

Generate only valid input; invalid input stays a fault path ([data.md](data.md)). Check the rule itself and do not rebuild the result the way the code does. When a run fails, fix the cause and keep the smallest failing input as an example test.

Write no property test, and name the rule in the summary, when:

- the function does I/O or reads the clock;
- the repo has no property test library, and the user did not ask to add one.
