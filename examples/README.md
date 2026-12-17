# Examples

Real output of the nstack scripts, made on this repo. `python3 scripts/check-skills.py` checks them, so they cannot drift from the rules.

| Example | Made with | What it shows |
| --- | --- | --- |
| [code-audit/scope.json](code-audit/scope.json) | `scope-change.mjs change --base origin/main --head cfd9cb9 --part-bytes 20000` | The commit that added the scope scripts: 16 files and 1,876 changed lines, split into 20 parts. No part is over 20,000 bytes. Each part has its context: whole functions, callers, callees, imports. Two parts only carry extra callers (`alsoReviews`). The coverage map puts every changed line in a part. |
| [architecture/modules.json](architecture/modules.json) | `scope-change.mjs modules --path skills/code-audit` | One pass per module of `skills/code-audit`, each with its interface, dependencies, and dependents. |
| [tech-design/2026-12-17-scope-change/](tech-design/2026-12-17-scope-change/) | by hand, then `ready-check.mjs` | A small design that passes ready-gate checks 1 to 6: the design of the scope script itself. |

There is no example of a full `code-audit` or `align-code` report yet. Those come from a real run on a real change, not from a script.
