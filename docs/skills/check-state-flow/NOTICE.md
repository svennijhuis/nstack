# Notice

The method is explicit-state model checking, as in TLA+ and its checker TLC by
Leslie Lamport: https://lamport.azurewebsites.net/tla/tla.html. The idea to
bundle the checker with the skill and draw the result as a mermaid chart comes
from the `statechart` skill in cursor/plugins:
https://github.com/cursor/plugins/tree/35a90942a7f02e1ebbc2443643179815f2147954/pstack/skills/statechart

The SVG chart is drawn with pele (https://pele.run, MIT, by kepano), as the
`statechart` skill does, and its colors follow that skill's
`references/render.md`.

The checker and the text of this skill are our own. Two downloads are pinned and
checked by sha256 before use: the JDK (`scripts/get-jdk.sh`), when no JDK 17 or
newer is installed, and pele 1.9.0 (`scripts/get-pele.sh`), for the SVG chart.

MIT License.
