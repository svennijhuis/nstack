# Writing a skill

Read this when you write or change a skill.

- `disable-model-invocation: true` makes a skill start only from its slash command, in Claude Code and Cursor. If the skill must also start when someone says a phrase, leave the flag out, and make the `description` say exactly when the skill starts. Details per harness: `skills/setup-home-repo/references/harnesses.md`.
- A new skill gets a row in the skills table of `README.md`, and a `NOTICE.md` in `docs/skills/<name>/` when its ideas come from elsewhere.
- A skill that calls an external skill names it in the Used by column of `skills/setup-nstack-skills/external-skills.md`.
- The standards a reviewer checks on a skill are in `docs/agents/code-standards.md`.
