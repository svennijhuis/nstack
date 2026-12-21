# Code standards

Read this when you review a change. `.github/scripts/check-skills.py` covers skill names, links, and anchors. These are the conventions it does not check.

## Skills

- A skill holds no scripts, unless its job is code the agent cannot write well each time, such as the checker of `check-state-flow`. A script has to keep up with every harness and file format it reads.
- A skill does not tell the agent what it can find out itself: where a harness keeps its files, how a file format is built, the flags of a common CLI. It says what to look for, and why.
- In a change to a rule, check every other place that states it: the skill's other files, its README row, and the PR description. They must all say the same thing.
- A skill that uses another skill's procedure names it ("as `leaving-pr-comments` does") and does not copy its commands. A copied command goes stale.
