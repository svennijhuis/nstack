#!/usr/bin/env python3
"""Scan a git diff for weakened tests and loosened checks.

Pure Python 3 standard library. No third-party packages.

Exit codes:
  0  no finding at or above --fail-on
  1  at least one finding at or above --fail-on
  2  usage error, or git could not produce a diff
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from dataclasses import dataclass
from typing import Iterable, List, Optional, Sequence


SEVERITY_RANK = {"high": 2, "medium": 1, "none": 0}

SKIP_PATTERNS = (
    re.compile(r"\.skip\b"),
    re.compile(r"\.only\b"),
    re.compile(r"\.fixme\b"),
    re.compile(r"\[Fact\s*\(\s*Skip\s*="),
    re.compile(r"pytest\.mark\.skip"),
    re.compile(r"\bt\.Skip(?:Now)?\b"),
)

ASSERT_MARKERS = ("expect(", "Assert.", "assert ", "should(", ".should")

WAIT_MARKERS = (
    "waitForTimeout",
    "Thread.Sleep",
    "Task.Delay",
    "time.sleep",
)

SUPPRESSION_MARKERS = (
    "@ts-ignore",
    "@ts-nocheck",
    "eslint-disable",
    "#pragma warning disable",
    "# noqa",
)

TEST_DIR_NAMES = {"test", "tests", "__tests__", "spec", "specs"}
TEST_FILE_RES = (
    re.compile(r"\.(?:test|spec)\.[^.]+$", re.I),
    re.compile(r"(?:^|/)test_[^/]+\.py$", re.I),
    re.compile(r"_test\.(?:py|go)$", re.I),
    re.compile(r"Tests?\.(?:java|cs|kt|kts)$"),
)

TSCONFIG_NAME_RE = re.compile(r"(?:^|/)tsconfig(?:\.[^/]+)?\.json$", re.I)
ESLINT_NAME_RE = re.compile(
    r"(?:^|/)(?:\.eslintrc(?:\.[^/]+)?|eslint\.config\.[^/]+)$",
    re.I,
)
WORKFLOW_RE = re.compile(r"(?:^|/)\.github/workflows/[^/]+\.ya?ml$", re.I)
PROPS_NAME_RE = re.compile(r"(?:^|/)Directory\.Build\.props$", re.I)

STRICT_FALSE_RE = re.compile(r"""['"]?strict['"]?\s*:\s*false\b""")
ESLINT_OFF_RE = re.compile(
    r"""(?:['"][^'"]+['"]|[A-Za-z0-9_/@.-]+)\s*:\s*(?:\[\s*)?['"]off['"]"""
)
CONTINUE_ON_ERROR_RE = re.compile(r"continue-on-error\s*:\s*true\b", re.I)


@dataclass
class Finding:
    severity: str
    kind: str
    path: str
    line: str
    detail: str


@dataclass
class FileDiff:
    path: str
    old_path: str
    added: List[str]
    deleted: List[str]
    is_deleted: bool = False
    is_new: bool = False


def normalize_path(path: str) -> str:
    path = path.replace("\\", "/")
    if path.startswith("a/") or path.startswith("b/"):
        path = path[2:]
    if path == "/dev/null":
        return ""
    return path


def is_test_path(path: str) -> bool:
    path = normalize_path(path)
    if not path:
        return False
    parts = [p for p in path.split("/") if p]
    if any(part.lower() in TEST_DIR_NAMES for part in parts[:-1]):
        return True
    name = parts[-1] if parts else path
    return any(rx.search(path) or rx.search(name) for rx in TEST_FILE_RES)


def is_tsconfig(path: str) -> bool:
    return bool(TSCONFIG_NAME_RE.search(normalize_path(path)))


def is_eslint_config(path: str) -> bool:
    return bool(ESLINT_NAME_RE.search(normalize_path(path)))


def is_workflow(path: str) -> bool:
    return bool(WORKFLOW_RE.search(normalize_path(path)))


def is_build_props(path: str) -> bool:
    return bool(PROPS_NAME_RE.search(normalize_path(path)))


def count_markers(lines: Sequence[str], markers: Sequence[str]) -> int:
    total = 0
    for line in lines:
        for marker in markers:
            total += line.count(marker)
    return total


def parse_diff(text: str) -> List[FileDiff]:
    files: List[FileDiff] = []
    current: Optional[FileDiff] = None
    old_path = ""
    new_path = ""

    def flush() -> None:
        nonlocal current
        if current is not None:
            files.append(current)
            current = None

    for raw in text.splitlines():
        if raw.startswith("diff --git "):
            flush()
            old_path = ""
            new_path = ""
            parts = raw.split(" ")
            if len(parts) >= 4:
                old_path = normalize_path(parts[2])
                new_path = normalize_path(parts[3])
            current = FileDiff(
                path=new_path or old_path,
                old_path=old_path,
                added=[],
                deleted=[],
            )
            continue
        if current is None:
            continue
        if raw.startswith("rename from "):
            current.old_path = normalize_path(raw[len("rename from ") :])
            continue
        if raw.startswith("rename to "):
            current.path = normalize_path(raw[len("rename to ") :])
            continue
        if raw.startswith("--- "):
            old_path = normalize_path(raw[4:].split("\t", 1)[0])
            if not old_path:
                current.is_new = True
            elif not current.old_path:
                current.old_path = old_path
            continue
        if raw.startswith("+++ "):
            new_path = normalize_path(raw[4:].split("\t", 1)[0])
            if not new_path:
                current.is_deleted = True
                current.path = current.old_path or old_path
            else:
                current.path = new_path
            continue
        if raw.startswith("@@"):
            continue
        if raw.startswith("+") and not raw.startswith("+++"):
            current.added.append(raw[1:])
            continue
        if raw.startswith("-") and not raw.startswith("---"):
            current.deleted.append(raw[1:])
            continue
    flush()
    return files


def first_matching_line(lines: Sequence[str], predicate) -> str:
    for line in lines:
        if predicate(line):
            return line.strip()
    return ""


def scan_file(file_diff: FileDiff) -> List[Finding]:
    findings: List[Finding] = []
    path = file_diff.path or file_diff.old_path
    test_file = is_test_path(path) or is_test_path(file_diff.old_path)

    if test_file:
        for line in file_diff.added:
            for pattern in SKIP_PATTERNS:
                if pattern.search(line):
                    findings.append(
                        Finding(
                            "high",
                            "skip-or-focus",
                            path,
                            line.strip(),
                            "added a test skip or focus",
                        )
                    )
                    break

        deleted_asserts = count_markers(file_diff.deleted, ASSERT_MARKERS)
        added_asserts = count_markers(file_diff.added, ASSERT_MARKERS)
        if deleted_asserts > added_asserts:
            findings.append(
                Finding(
                    "high",
                    "deleted-assertions",
                    path,
                    first_matching_line(
                        file_diff.deleted,
                        lambda line: any(marker in line for marker in ASSERT_MARKERS),
                    ),
                    "net deleted assertions: %d removed, %d added"
                    % (deleted_asserts, added_asserts),
                )
            )

        for line in file_diff.added:
            if any(marker in line for marker in WAIT_MARKERS):
                findings.append(
                    Finding(
                        "medium",
                        "flaky-wait",
                        path,
                        line.strip(),
                        "added a fixed wait",
                    )
                )

    for line in file_diff.added:
        if any(marker in line for marker in SUPPRESSION_MARKERS):
            findings.append(
                Finding(
                    "medium",
                    "suppression",
                    path,
                    line.strip(),
                    "added a lint or type suppression",
                )
            )

    if is_tsconfig(path):
        for line in file_diff.added:
            if STRICT_FALSE_RE.search(line):
                findings.append(
                    Finding(
                        "high",
                        "loosened-config",
                        path,
                        line.strip(),
                        "set TypeScript strict to false",
                    )
                )

    if is_build_props(path):
        for line in file_diff.added:
            if "<Nullable>disable</Nullable>" in line.replace(" ", ""):
                findings.append(
                    Finding(
                        "high",
                        "loosened-config",
                        path,
                        line.strip(),
                        "disabled nullable reference types",
                    )
                )
            if "<TreatWarningsAsErrors>false</TreatWarningsAsErrors>" in line.replace(
                " ", ""
            ):
                findings.append(
                    Finding(
                        "high",
                        "loosened-config",
                        path,
                        line.strip(),
                        "stopped treating warnings as errors",
                    )
                )
            if "<NoWarn>" in line or "<NoWarn " in line:
                findings.append(
                    Finding(
                        "high",
                        "loosened-config",
                        path,
                        line.strip(),
                        "added a NoWarn suppression",
                    )
                )

    if is_eslint_config(path):
        for line in file_diff.added:
            if ESLINT_OFF_RE.search(line):
                findings.append(
                    Finding(
                        "high",
                        "loosened-config",
                        path,
                        line.strip(),
                        "set an ESLint rule to off",
                    )
                )

    if is_workflow(path):
        for line in file_diff.added:
            if CONTINUE_ON_ERROR_RE.search(line):
                findings.append(
                    Finding(
                        "high",
                        "loosened-config",
                        path,
                        line.strip(),
                        "set continue-on-error to true",
                    )
                )

    return findings


def scan_diff(text: str) -> List[Finding]:
    findings: List[Finding] = []
    for file_diff in parse_diff(text):
        findings.extend(scan_file(file_diff))
    return findings


def run_git(args: Sequence[str], cwd: Optional[str] = None) -> str:
    try:
        completed = subprocess.run(
            ["git", *args],
            cwd=cwd,
            check=False,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
    except OSError as exc:
        raise RuntimeError("git is not available: %s" % exc) from exc
    if completed.returncode != 0:
        err = completed.stderr.strip() or "git %s failed" % " ".join(args)
        raise RuntimeError(err)
    return completed.stdout


def load_diff(args: argparse.Namespace) -> str:
    if args.diff_file:
        try:
            with open(args.diff_file, "r", encoding="utf-8") as handle:
                return handle.read()
        except OSError as exc:
            raise RuntimeError("could not read --diff-file: %s" % exc) from exc
    git_args = ["diff", "--no-color", "--no-ext-diff", "--find-renames"]
    if args.staged:
        git_args.append("--cached")
    elif args.base:
        git_args.append(args.base)
    else:
        git_args.append("HEAD")
    return run_git(git_args)


def should_fail(findings: Iterable[Finding], fail_on: str) -> bool:
    threshold = SEVERITY_RANK[fail_on]
    if threshold == 0:
        return False
    return any(SEVERITY_RANK[item.severity] >= threshold for item in findings)


def format_finding(item: Finding) -> str:
    line = item.line.replace("\t", " ")
    if len(line) > 160:
        line = line[:157] + "..."
    return "%s  %s  %s  %s  %s" % (
        item.severity,
        item.kind,
        item.path,
        item.detail,
        line,
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Scan a git diff for test skips, deleted assertions, flaky waits, "
            "suppressions, and loosened strictness configs."
        )
    )
    source = parser.add_mutually_exclusive_group()
    source.add_argument(
        "--base",
        metavar="REF",
        help="diff the working tree against REF (for a pull request, the base branch)",
    )
    source.add_argument(
        "--staged",
        action="store_true",
        help="diff the index against HEAD",
    )
    source.add_argument(
        "--diff-file",
        metavar="PATH",
        help="read a unified diff from PATH instead of running git",
    )
    parser.add_argument(
        "--fail-on",
        choices=("high", "medium", "none"),
        default="high",
        help="exit 1 when a finding is at this severity or higher (default: high)",
    )
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        diff_text = load_diff(args)
    except RuntimeError as exc:
        print("scan-test-and-config-diff: %s" % exc, file=sys.stderr)
        return 2
    findings = scan_diff(diff_text)
    if not findings:
        print("no findings")
        return 0
    for item in findings:
        print(format_finding(item))
    high = sum(1 for item in findings if item.severity == "high")
    medium = sum(1 for item in findings if item.severity == "medium")
    print("summary: %d high, %d medium" % (high, medium), file=sys.stderr)
    return 1 if should_fail(findings, args.fail_on) else 0


if __name__ == "__main__":
    sys.exit(main())
