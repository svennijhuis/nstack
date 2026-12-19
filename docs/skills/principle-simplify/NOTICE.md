# Notice

nstack's `principle-simplify` restates these ideas in its own words:

- Default to subtraction, remove before you build, cut before you polish, no speculative validators or guards, delete stubs: pstack `principle-subtract-before-you-add`, https://github.com/cursor/plugins/blob/main/pstack/skills/principle-subtract-before-you-add/SKILL.md
- The smallest diff, fewer lines beat boilerplate: pstack `principle-laziness-protocol`, https://github.com/cursor/plugins/blob/main/pstack/skills/principle-laziness-protocol/SKILL.md
- Collapse forward-only layers, shrink state scope, derive instead of sync, and the "where does X come from, what can change X" test: pstack `principle-minimize-reader-load`, https://github.com/cursor/plugins/blob/main/pstack/skills/principle-minimize-reader-load/SKILL.md
- Keep the behavior, clarity over brevity, focus on changed code: Anthropic `code-simplifier`, https://github.com/anthropics/claude-plugins-official/blob/main/plugins/code-simplifier/agents/code-simplifier.md
- Simplicity first, surgical changes, every changed line traces to the request: `karpathy-guidelines`, https://github.com/forrestchang/andrej-karpathy-skills/blob/main/skills/karpathy-guidelines/SKILL.md

It differs on purpose. The pstack skills are not imported: they are opt-in only, and the laziness protocol's "pass the result as a simple flag" breaks `principle-functions` rule 5. Every other nstack skill wins over this one.
