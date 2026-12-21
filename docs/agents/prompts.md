# Prompts

Read this when you write a prompt or a ticket for work in this repo.

## A new skill

Say each of these, or the agent will ask, guess, or build the wrong thing:

- What the skill reviews or makes, and its unit: a session, a PR, a path, a design.
- Its name.
- When it starts: only on its slash command, or also when someone says a phrase.
- What it reads and what it writes, and what it must never change.
- The result you want: a local branch, or a PR.
- A skill to start from, if any, and what to keep from it and what to drop.

Example:

```text
Make a new nstack skill, retro-session, and open a PR with it.
It runs a retro on one coding session or several (the current one by default), not on a PR.
Start from AI Hero's retro skill and keep what is good in it. Report what is missing in the ADRs,
what worked and did not in each skill with the fix, better prompts from the human, lint and other checks,
and code standards. It starts only on /retro-session, or when someone says "run retro-session".
```
