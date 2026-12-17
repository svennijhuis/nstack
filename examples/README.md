# Examples

Real output of the nstack scripts, made on this repo. `python3 scripts/check-skills.py` checks them, so they cannot drift from the rules.

| Example | Made with | What it shows |
| --- | --- | --- |
| [code-audit/scope.json](code-audit/scope.json) | `scope-change.mjs change --base c2efe60~1 --head c2efe60 --part-bytes 12000` | The commit that added `check-installed.mjs`: 3 files and 296 changed lines in 4 parts, none over 12,000 bytes. Each part lists its context: whole functions, callers, callees, imports. Part `p4` carries only extra callers of the test file's helpers, and reviews the same change again (`alsoReviews`). The coverage map puts every changed line in exactly one part. |
| [architecture/modules.json](architecture/modules.json) | `scope-change.mjs modules --path skills/code-audit` | One pass per module of `skills/code-audit`, each with its interface, dependencies, and dependents. |
| [tech-design/2026-12-17-scope-change/](tech-design/2026-12-17-scope-change/) | by hand, then `ready-check.mjs` | A small design that passes ready-gate checks 1 to 6: the design of the scope script itself. |

There is no example of a full `code-audit` or `align-code` report yet. Those come from a real run on a real change, not from a script.
