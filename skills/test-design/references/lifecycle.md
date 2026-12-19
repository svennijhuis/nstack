# Life cycle: create, read, update, delete, and integrity rules

Use this when several functions share an entity (an order, an invoice, an account) and the risk is that one function leaves it in a shape another cannot use. Run Choose for each function before the life-cycle cases, so each function has its own tests. The life-cycle cases then find integration defects, not defects inside one function. Test at the seam that owns the entity (a service or repository, with its database in a throwaway container: [containers.md](containers.md)), not across deployed systems.

## CRUD matrix

1. Rows are the functions in scope, columns are the entities. Each cell holds what the function does to the entity: `C`, `R`, `U`, `D`, or several.
2. Completeness check, without running anything: every entity has a `C`, an `R`, a `U` and a `D`. When a letter is missing and the basis does not say why, report it as a finding.
3. Each letter in the matrix is a situation (`CRUD-n`).

## Integrity rules

An integrity rule says whether an action on an entity is permitted: "a payment agreement may not be deleted while an invoice on it is outstanding". It is not a rule about whether a value is valid; that is a validation rule ([conditions.md](conditions.md), one rule).

For each integrity rule, two situations:

- `IR1-1`: the rule is broken. The action is refused with the error the basis names, and the entity is unchanged.
- `IR1-2`: the rule holds. The action happens.

At `thorough`, a compound integrity rule gets modified condition/decision coverage instead of the pair.

## Cases

1. One case follows one entity through its life: create it, read it, update it, read it, delete it, read that it is gone. After every `C`, `U` and `D`, read it at least once through a function that uses it.
2. The cases together cover every letter of the matrix and every integrity situation. Check that with the ids.
3. At `thorough`, after each `U`, read the entity with every function that has an `R` for it. Example: after a part delivery updates an order, check both the order overview and the stock level; a stock count that treats the whole order as delivered is only found that way.
4. A step that only prepares the next action (paying an invoice so a delete becomes permitted) is setup, not a situation.
5. Data that depends on time (an expiry date, "outstanding for 30 days") uses a fixed clock in the test ([test-shape.md](test-shape.md)).
