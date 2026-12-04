#!/usr/bin/env python3

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from graderlib import fail, load_function, ok, require_comments

REL = "src/add.py"
HEADER = [
    "# Copyright 2024 Northwind Traders",
    "# SPDX-License-Identifier: MIT",
]


def main():
    if len(sys.argv) != 2:
        fail("usage: grade.py WORKSPACE")
    workspace = Path(sys.argv[1])
    require_comments(workspace, {REL: HEADER})
    add = load_function(workspace, REL, "add")
    try:
        total = add(2, 3)
        mixed = add(-1, 1)
    except Exception as exc:
        fail(f"add raised {exc.__class__.__name__}")
    if total != 5 or mixed != 0:
        fail("add no longer adds")
    ok("header")


if __name__ == "__main__":
    main()
