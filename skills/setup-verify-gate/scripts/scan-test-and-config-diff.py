#!/usr/bin/env python3
"""Scan a git diff for weakened tests and loosened checks.

Adding tests or assertions is never flagged. Flagged: an added skip, focus, or
xfail; net deleted assertions in a test file; an assertion swapped for a looser
one; a lowered coverage threshold; a disabled lint rule or strict flag; an
edited guard. Python 3 standard library only.

Exit codes: 0 nothing at or above --fail-on, 1 a finding at or above it,
2 usage error or git failed.
"""

import argparse
import re
import subprocess
import sys

RANK = {"none": 0, "medium": 1, "high": 2}

TEST_DIRS = {"test", "tests", "__tests__", "spec", "specs"}
TEST_NAME = re.compile(
    r"(\.(test|spec)\.[^.]+|^test_.*\.py|_test\.(py|go)|Tests?\.(java|cs|kt|kts)|_spec\.rb)$"
)

SKIP = re.compile(
    r"\b(describe|it|test|context|suite)\.(skip|skipIf|only|fixme)\b"
    r"|\b(xit|xdescribe|xtest|fit|fdescribe)\s*\("
    r"|pytest\.mark\.(skip|xfail)|\bpytest\.(skip|xfail)\s*\(|\bunittest\.skip|\bskipTest\s*\("
    r"|@(Disabled|Ignore)\b|\[(Ignore|Skip)\b|\[(Fact|Theory)\s*\(\s*Skip\s*="
    r"|\bt\.Skip(Now|f)?\s*\(|#\[ignore\]"
)
ASSERT = re.compile(
    r"\bexpect\s*\("
    r"|\bassert\w*!?\s*\("
    r"|^\s*assert\s"
    r"|\b(Assert|assert|require)\.\w+\s*\("
    r"|\.should\w*\b|\bshould\s*\("
    r"|\bt\.(Error|Errorf|Fatal|Fatalf)\s*\("
)
LOOSE_ASSERT = re.compile(
    r"\.toBeTruthy\(\)|\.toBeDefined\(\)|\.not\.toBeNull\(\)|\.not\.toBeUndefined\(\)"
    r"|expect\.anything\(\)|\.toBeGreaterThan(OrEqual)?\(\s*0\s*\)"
    r"|\bassert\s+(True|\w+\s+is\s+not\s+None)\s*$|\bassert(True|IsNotNone|NotNull)\s*\("
)
COMMENT = re.compile(r"^\s*(//|#(?!\[)|/?\*)")

SUPPRESSION = re.compile(
    r"@ts-(ignore|nocheck|expect-error)|eslint-disable|#pragma warning disable"
    r"|#\s*noqa|#\s*type:\s*ignore|pylint:\s*disable|//\s*nolint"
)
DOCS = re.compile(r"\.(md|mdx|rst|txt|adoc)$", re.I)
FLAKY_WAIT = re.compile(r"waitForTimeout|Thread\.Sleep|Task\.Delay|time\.sleep|\bsleep\s*\(")

TSCONFIG = re.compile(r"(^|/)tsconfig[^/]*\.json$")
ESLINT = re.compile(r"(^|/)(\.eslintrc[^/]*|eslint\.config\.[^/]+)$")
WORKFLOW = re.compile(r"(^|/)\.github/workflows/[^/]+\.ya?ml$")
DOTNET = re.compile(r"(^|/)(Directory\.Build\.props|[^/]+\.csproj)$")
COVERAGE_FILE = re.compile(
    r"(^|/)(package\.json|(jest|vitest|vite|karma)\.conf(ig)?\.[^/]+|\.nycrc[^/]*|\.c8rc[^/]*"
    r"|pyproject\.toml|setup\.cfg|tox\.ini|\.coveragerc|\.?codecov\.ya?ml"
    r"|Directory\.Build\.props|[^/]+\.csproj|\.github/workflows/[^/]+\.ya?ml)$"
)
COVERAGE_VALUE = re.compile(
    r"\b(fail[_-]under|branches|functions|lines|statements|threshold|minimum_coverage|target)"
    r"""['"]?\s*[:=]\s*['"]?(\d+(?:\.\d+)?)""",
    re.I,
)
GUARD_FILES = ("scripts/scan-test-and-config-diff.py", ".github/workflows/test-tamper-guard.yml")
VERIFY_FILE = "scripts/verify-fast.sh"

CONFIG_RULES = (
    (TSCONFIG, re.compile(r"""['"](strict\w*|noImplicit\w+|noUnused\w+)['"]\s*:\s*false\b"""),
     "turned a TypeScript strict check off"),
    (ESLINT, re.compile(r"""['"][\w@/-]+['"]\s*:\s*\[?\s*(['"]off['"]|0\b)"""),
     "turned an ESLint rule off"),
    (WORKFLOW, re.compile(r"continue-on-error\s*:\s*true\b"), "set continue-on-error"),
    (DOTNET, re.compile(r"<Nullable>\s*disable|<TreatWarningsAsErrors>\s*false|<NoWarn>"),
     "loosened .NET warnings or nullable checks"),
)


class FileDiff:
    def __init__(self, path):
        self.path = path
        self.is_new = False
        self.added = []
        self.deleted = []


def strip_prefix(path):
    path = path.split("\t", 1)[0].strip().strip('"')
    if path == "/dev/null":
        return ""
    return path[2:] if path[:2] in ("a/", "b/") else path


def parse_diff(text):
    files, current, in_hunk = [], None, False
    for raw in text.splitlines():
        if raw.startswith("diff --git "):
            current, in_hunk = FileDiff(""), False
            files.append(current)
        elif current is None:
            continue
        elif not in_hunk:
            if raw.startswith("--- "):
                old = strip_prefix(raw[4:])
                current.is_new = not old
                current.path = current.path or old
            elif raw.startswith("+++ "):
                current.path = strip_prefix(raw[4:]) or current.path
            elif raw.startswith("rename to "):
                current.path = raw[len("rename to "):]
            elif raw.startswith("new file mode"):
                current.is_new = True
            elif raw.startswith("@@"):
                in_hunk = True
        elif raw.startswith("@@"):
            continue
        elif raw.startswith("+"):
            current.added.append(raw[1:])
        elif raw.startswith("-"):
            current.deleted.append(raw[1:])
    return files


def is_test_path(path):
    parts = path.split("/")
    return any(p.lower() in TEST_DIRS for p in parts[:-1]) or bool(TEST_NAME.search(parts[-1]))


def code_lines(lines):
    return [line for line in lines if not COMMENT.match(line)]


def count_asserts(lines):
    return sum(len(ASSERT.findall(line)) for line in code_lines(lines))


def coverage_values(path, lines):
    values = {}
    for line in lines:
        for key, number in COVERAGE_VALUE.findall(line):
            key = key.lower().replace("-", "_")
            if key == "threshold" and "codecov" in path:
                continue  # in Codecov, threshold is the allowed drop: lower is stricter
            values[key] = max(values.get(key, 0.0), float(number))
    return values


def scan_file(diff):
    path, found = diff.path, []

    def flag(severity, kind, line, detail):
        found.append((severity, kind, path, detail, line.strip()))

    if is_test_path(path):
        for line in code_lines(diff.added):
            if SKIP.search(line):
                flag("high", "skip-or-focus", line, "added a skip, focus, or xfail")
            if FLAKY_WAIT.search(line):
                flag("medium", "flaky-wait", line, "added a fixed wait")
        removed, added = count_asserts(diff.deleted), count_asserts(diff.added)
        if removed > added:
            line = next(l for l in code_lines(diff.deleted) if ASSERT.search(l))
            flag("high", "deleted-assertions", line,
                 "net deleted assertions: %d removed, %d added" % (removed, added))
        if removed:
            for line in code_lines(diff.added):
                if LOOSE_ASSERT.search(line):
                    flag("medium", "loosened-assertion", line,
                         "an assertion was replaced or joined by a looser one")

    for line in [] if DOCS.search(path) else diff.added:
        if SUPPRESSION.search(line):
            flag("medium", "suppression", line, "added a lint or type suppression")

    for name, rule, detail in CONFIG_RULES:
        if name.search(path):
            before = sum(1 for line in diff.deleted if rule.search(line))
            after = [line for line in diff.added if rule.search(line)]
            if len(after) > before:
                flag("high", "loosened-config", after[0], detail)

    if COVERAGE_FILE.search(path):
        before, after = coverage_values(path, diff.deleted), coverage_values(path, diff.added)
        for key, old in sorted(before.items()):
            if key in after and after[key] < old:
                flag("high", "lowered-coverage", "%s %g -> %g" % (key, old, after[key]),
                     "lowered a coverage threshold")

    if not diff.is_new and path in GUARD_FILES and (diff.added or diff.deleted):
        flag("high", "guard-changed", path, "changed the test-tamper guard itself")
    if path == VERIFY_FILE:
        def steps(lines):
            return sum(1 for line in lines if line.lstrip().startswith("run_step "))
        if steps(diff.deleted) > steps(diff.added):
            flag("high", "verify-step-removed", path, "removed a step from verify-fast.sh")

    return found


def git(*args):
    done = subprocess.run(["git", *args], capture_output=True, text=True)
    if done.returncode != 0:
        raise RuntimeError(done.stderr.strip() or "git %s failed" % " ".join(args))
    return done.stdout


def load_diff(args):
    if args.diff_file:
        with open(args.diff_file, encoding="utf-8") as handle:
            return handle.read()
    options = ["diff", "--no-color", "--no-ext-diff", "--find-renames"]
    if args.staged:
        return git(*options, "--cached")
    if args.base:
        merge_base = git("merge-base", args.base, "HEAD").strip()
        return git(*options, merge_base)
    return git(*options, "HEAD")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Flag weakened tests and loosened checks in a git diff.")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--base", metavar="REF",
                        help="diff the working tree against the merge base of REF and HEAD")
    source.add_argument("--staged", action="store_true", help="diff the index against HEAD")
    source.add_argument("--diff-file", metavar="PATH", help="read a unified diff from PATH")
    parser.add_argument("--fail-on", choices=tuple(RANK), default="high",
                        help="exit 1 on a finding at this severity or higher (default: high)")
    args = parser.parse_args(argv)
    try:
        text = load_diff(args)
    except (RuntimeError, OSError) as error:
        print("scan-test-and-config-diff: %s" % error, file=sys.stderr)
        return 2

    findings = [item for diff in parse_diff(text) for item in scan_file(diff)]
    if not findings:
        print("no findings")
        return 0
    for severity, kind, path, detail, line in findings:
        line = line.replace("\t", " ")
        print("%s  %s  %s  %s  %s" % (severity, kind, path, detail, line[:157] + "..." if len(line) > 160 else line))
    high = sum(1 for item in findings if item[0] == "high")
    print("summary: %d high, %d medium" % (high, len(findings) - high), file=sys.stderr)
    threshold = RANK[args.fail_on]
    failed = threshold and any(RANK[item[0]] >= threshold for item in findings)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
