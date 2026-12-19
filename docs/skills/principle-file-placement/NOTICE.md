# Notice

nstack's `principle-file-placement` restates these ideas in its own words:

- Detect a layer, feature, or hybrid layout, and check sibling casing and suffix: Citadel `organize`, https://github.com/SethGammon/Citadel/blob/main/skills/organize/SKILL.md
- Use two or three files of the same type as models, put tests where sibling tests are, wire in registrations: Citadel `scaffold`, https://github.com/SethGammon/Citadel/blob/main/skills/scaffold/SKILL.md
- Code stays with its feature and goes to a shared folder only when its use is broad: `codebase-conventions`, https://www.skills.sh/ilamanov/skills/codebase-conventions

It differs on purpose: no manifest, no hook, and it does not ask the user. Names follow `principle-naming`, and which types share a file follows `principle-data-abstraction` rule 6.
