# Notice

The test design techniques, coverage types, and test intensity levels follow TMAP (Sogeti), as published at https://www.tmap.net/building-blocks/test-design-techniques/ and the pages it links to. The skill restates them in its own words and adds its own choices for test-first work; where it differs from TMAP (its intensity table, its scope), it says so. The saved plan is TMAP's logical test design: the situation list, which is what shows the coverage and can be run again. A screen scenario is the same situation in the use case shape (actor, precondition, trigger, visible result), and it checks the function, not the sequence of screens. Screen states use the state technique, including a menu or a screen state. A value typed into a field uses the data technique. Fonts, positions, and usability stay out, as TMAP leaves the appearance group out and keeps presentation checks separate from the value check.

Test-first loop, seams, and test anti-patterns: Matt Pocock's `tdd` skill, https://github.com/mattpocock/skills/blob/4cf254eb8ad1036500595515332f8b3030c25cce/skills/engineering/tdd/SKILL.md

MIT License.
