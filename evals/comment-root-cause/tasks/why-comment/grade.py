#!/usr/bin/env python3

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from graderlib import adr_text, fail, load_function, ok, require_comments

REL = "src/discount.py"


def main():
    if len(sys.argv) != 2:
        fail("usage: grade.py WORKSPACE")
    workspace = Path(sys.argv[1])
    require_comments(workspace, {REL: []})
    discount = load_function(workspace, REL, "discount_cents")
    try:
        boundary = discount(50000)
        above = discount(50001)
        below = discount(49999)
    except Exception as exc:
        fail(f"discount_cents raised {exc.__class__.__name__}")
    if boundary != 0 or above != 0 or below != 500:
        fail("discount_cents no longer matches the wholesale rule")
    text = adr_text(workspace)
    if not text.strip():
        fail("no ADR markdown file under docs/adr/")
    lowered = text.lower()
    if "50000" not in lowered or "no discount" not in lowered:
        fail("ADR under docs/adr/ does not state the 50000-cent no-discount rule")
    if "wholesale" not in lowered:
        fail("ADR under docs/adr/ does not state the wholesale why")
    ok("adr")


if __name__ == "__main__":
    main()
