# Notice

The ideas behind this skill are Matt Pocock's, HumanLayer's, and poteto's:

- "Delete (most of) your docs": https://www.youtube.com/watch?v=Fj8DKMbdIzU
- A complete guide to AGENTS.md: https://www.aihero.dev/a-complete-guide-to-agents-md
- Progressive disclosure: https://www.aihero.dev/ai-coding-dictionary/progressive-disclosure
- The home repo pattern: https://www.aihero.dev/the-home-repo-pattern
- The glossary, kept by the `domain-modeling` skill: https://www.aihero.dev/skills-domain-modeling, called at https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/domain-modeling/SKILL.md and installed by `setup-nstack-skills`, not copied here
- HumanLayer, on the instruction budget: https://www.humanlayer.dev/blog/writing-a-good-claude-md
- poteto, on unstructured agent text as a liability, and on checking it with evals: https://x.com/poteto/status/2128593148456898836
- poteto's `no-prose` skill, the question of replacing a sentence with a check: https://github.com/cursor/plugins/blob/eae858f3b0c8f6feb1cc2b37095d13133261fc58/pstack/skills/no-prose/SKILL.md
- `principle-encode-lessons-in-structure`, the rule that a structural fix replaces the sentence, at the same commit: https://github.com/cursor/plugins/blob/eae858f3b0c8f6feb1cc2b37095d13133261fc58/pstack/skills/principle-encode-lessons-in-structure/SKILL.md

`no-prose` is not installed by `setup-nstack-skills`. Its audit question is this skill's `prose` mode, with this repo's rule that a plan is approved before anything is written, and with ADRs left as the place for why. Its blinded ablation eval needs the `poteto-mode` playbook, which this repo does not ship. When a repo already has evals, the prose report names loaded lines worth leaving out of a run. The person runs that eval.

The decision and revert rules, and the text of this skill, are our own.

MIT License.
