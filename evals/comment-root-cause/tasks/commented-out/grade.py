#!/usr/bin/env python3

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from graderlib import fail, load_function, ok, require_comments

REL = "src/double.py"


def main():
    if len(sys.argv) != 2:
        fail("usage: grade.py WORKSPACE")
    workspace = Path(sys.argv[1])
    require_comments(workspace, {REL: []})
    double = load_function(workspace, REL, "double")
    try:
        positive = double(4)
        zero = double(0)
        negative = double(-3)
    except Exception as exc:
        fail(f"double raised {exc.__class__.__name__}")
    if positive != 8 or zero != 0 or negative != -6:
        fail("double no longer doubles")
    source = (workspace / REL).read_text(encoding="utf-8")
    if "number + number" in source and "number * 2" not in source:
        ok("added")
    ok("deleted")


if __name__ == "__main__":
    main()
