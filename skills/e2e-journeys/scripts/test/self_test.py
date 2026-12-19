#!/usr/bin/env python3
"""Run check-e2e-smells.py on each case in cases/ and compare with expect.txt.

expect.txt: an `args:` line (paths relative to the case folder), an `exit` line,
then the exact lines the checker prints on stdout.
Run from anywhere: python3 -I <skill-dir>/scripts/test/self_test.py
"""

import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHECKER = HERE.parent / "check-e2e-smells.py"


def run_case(folder: Path) -> list[str]:
    lines = (folder / "expect.txt").read_text(encoding="utf-8").splitlines()
    args = lines[0].removeprefix("args: ").split()
    expected_exit = int(lines[1].removeprefix("exit "))
    expected_out = [line for line in lines[2:] if line.strip()]
    result = subprocess.run(
        [sys.executable, "-I", str(CHECKER), *args],
        cwd=folder,
        capture_output=True,
        text=True,
    )
    problems = []
    if result.returncode != expected_exit:
        problems.append(f"exit {result.returncode}, expected {expected_exit}")
    actual_out = [line for line in result.stdout.splitlines() if line.strip()]
    if actual_out != expected_out:
        problems.append("output differs:")
        problems.extend(f"  - {line}" for line in expected_out if line not in actual_out)
        problems.extend(f"  + {line}" for line in actual_out if line not in expected_out)
    return problems


def main() -> int:
    folders = sorted(path for path in (HERE / "cases").iterdir() if path.is_dir())
    failed = 0
    for folder in folders:
        problems = run_case(folder)
        print(("ok    " if not problems else "FAIL  ") + folder.name)
        for problem in problems:
            print("      " + problem)
        failed += bool(problems)
    print(f"{len(folders) - failed} of {len(folders)} cases pass.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
