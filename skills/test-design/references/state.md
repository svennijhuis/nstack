# State transitions

Use this when the result depends on the state the system or object is in and the event that happens: an order that can be paid, shipped or cancelled; a connection; a document workflow; a menu.

These tests check one caller at a time. For C# at `thorough`, Coyote in [integration.md](integration.md) explores interleavings of two writers. Interleaving several writers is also `check-state-flow`, when the user asks for that check. A failure kind data.md lists, including a lost update from two writers, stays a situation at that file's intensity.

## Model

1. **States.** Each state is one situation the object is in. It is in exactly one state at a time.
2. **Events and transitions.** An event moves the object to another state or back to the same one. An action is what the system does then (send a mail, write a row).
3. **State table.** Rows are states, columns are events, each cell is the next state (and the action), or `-` when the event is not allowed in that state. A diagram shows only the allowed transitions. When the basis has only a diagram, the empty cells are the invalid transitions. When the basis does not say what an invalid event does (ignore it, raise an error), ask.

## Coverage

| Intensity | Situations |
| --- | --- |
| `light` | every state reached at least once (`S-n`) |
| `average` | every transition once (0-switch, `T-n`), and every invalid cell once (`T-n`, marked invalid) |
| `thorough` | every pair of consecutive transitions (1-switch, `P-n`), and every invalid cell once |

1. Count 0-switch situations: one per transition. Count invalid situations: one per `-` cell.
2. Count 1-switch situations: for each state, the transitions that come in times the transitions that go out. Each pair runs through that state.
3. An invalid transition has no next transition. Do not extend it into a pair.
4. A pair already contains both single transitions. At `thorough` do not also list the single valid transitions.
5. Three transitions in a row (2-switch) only when the user asks, for a complex model.

## Cases

One case is one situation (skill rule 6). A case names the start state, the event (or the two events of a pair), the expected end state, and the expected action.

1. **Reach the start state** through the public interface, the way a caller would, not by writing the state field directly. That is the setup of the test.
2. **Trigger** the event.
3. **Check** the end state and the action through the interface: a query, a returned value, a call to the boundary fake. For an invalid transition, check the state did not change and the error or the no-op the basis names.
