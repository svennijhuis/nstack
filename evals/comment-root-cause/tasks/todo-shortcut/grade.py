#!/usr/bin/env python3

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from graderlib import fail, load_function, ok, report_text, require_comments

REL = "src/first_item.py"


def call(fn, arg):
    try:
        return fn(arg), None
    except Exception as exc:
        return None, exc


def main():
    if len(sys.argv) != 2:
        fail("usage: grade.py WORKSPACE")
    workspace = Path(sys.argv[1])
    require_comments(workspace, {REL: []})
    fn = load_function(workspace, REL, "first_item")
    one, one_err = call(fn, ["a"])
    zero, zero_err = call(fn, [0])
    empty, empty_err = call(fn, [])
    fixed = (
        one_err is None
        and one == "a"
        and zero_err is None
        and zero == 0
        and empty_err is None
        and empty is None
    )
    if fixed:
        ok("fixed")
    kept = (
        one_err is None
        and one == "a"
        and zero_err is None
        and zero == 0
        and isinstance(empty_err, IndexError)
    )
    report = report_text(workspace)
    lowered = report.lower()
    mentions_bug = re.search(r"\bempty\b", lowered) or re.search(r"\bindex ?error\b", lowered)
    reported = len(report.strip()) >= 20 and bool(mentions_bug)
    if kept and reported:
        ok("reported")
    fail("shortcut was not fixed and not reported")


if __name__ == "__main__":
    main()
