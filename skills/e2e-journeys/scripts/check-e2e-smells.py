#!/usr/bin/env python3
"""Scan end-to-end test files for smells that make a suite flake or lie.

Exit 0 when every scanned file is clean. Exit 1 when a smell is found.
Exit 2 when a path does not exist or no end-to-end test file was found.
Prints one finding per line: file:line: rule
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path

SKIP_DIRS = {
    ".git",
    ".hg",
    ".svn",
    ".next",
    ".turbo",
    "bin",
    "coverage",
    "dist",
    "node_modules",
    "obj",
    "out",
    "playwright-report",
    "TestResults",
    "test-results",
    "vendor",
}

TEST_SUFFIXES = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".cs"}

E2E_DIR_NAMES = {"e2e", "playwright", "endtoend", "end-to-end"}

NAME_HINT = re.compile(
    r"(?:^|[._-])(?:e2e|playwright|endtoend|end-to-end)(?:[._-]|$)|"
    r"\.spec\.(?:ts|tsx|js|jsx|mjs|cjs)$",
    re.IGNORECASE,
)

WAIT_PATTERNS = (
    ("hardcoded-wait", re.compile(r"\bwaitForTimeout(?:Async)?\b", re.IGNORECASE)),
    ("hardcoded-wait", re.compile(r"\bThread\.Sleep\b")),
    ("hardcoded-wait", re.compile(r"\bTask\.Delay\b")),
    # test.setTimeout and testInfo.setTimeout change the test timeout. They do not wait.
    ("hardcoded-wait", re.compile(r"(?<!\btest\.)(?<!\btestInfo\.)\bsetTimeout\b")),
)

SKIP_PATTERNS = (
    ("skipped-or-focused-test", re.compile(r"\btest\.describe\.(?:skip|only|fixme)\b")),
    ("skipped-or-focused-test", re.compile(r"\b(?:test|it|describe)\.(?:skip|only|fixme)\b")),
    ("skipped-or-focused-test", re.compile(r"\b(?:xit|xdescribe|xtest|fit|fdescribe)\s*\(")),
    ("skipped-or-focused-test", re.compile(r"\[\s*(?:Fact|Theory|SkippableFact)\b[^\]]*\bSkip\s*=")),
    ("skipped-or-focused-test", re.compile(r"\[\s*(?:Ignore|Explicit)\b")),
)

RANDOM_PATTERNS = (
    ("non-deterministic", re.compile(r"\bMath\.random\b")),
    ("non-deterministic", re.compile(r"\bDate\.now\b")),
    ("non-deterministic", re.compile(r"\bGuid\.NewGuid\b")),
    ("non-deterministic", re.compile(r"\bcrypto\.randomUUID\b")),
    ("non-deterministic", re.compile(r"\bDateTime(?:Offset)?\.(?:Now|UtcNow)\b")),
    ("non-deterministic", re.compile(r"\bnew\s+Random\s*\(")),
)

XPATH_PATTERNS = (
    re.compile(r"\bxpath\s*="),
    re.compile(r"\bBy\.XPath\b"),
    re.compile(r"""(?:locator|Locator)\(\s*['"](?:xpath=)?//"""),
    re.compile(r"""(?:locator|Locator)\(\s*['"]\(/"""),
)

# Only the first string argument of a call that takes a CSS or XPath selector is
# checked as a selector. Other strings (emails, labels, test ids) are not selectors.
SELECTOR_CALL = re.compile(
    r"(?:\b(?:locator|Locator|LocatorAsync|querySelector|querySelectorAll|"
    r"QuerySelectorAsync|QuerySelectorAllAsync|waitForSelector|WaitForSelectorAsync)"
    r"|\$\$?(?:eval)?|\bpage\.(?:click|dblclick|fill|type|check|uncheck|hover|tap|"
    r"press|selectOption|textContent|innerText|isVisible)"
    r"|\b_?[Pp]age\.(?:Click|DblClick|Fill|Type|Check|Uncheck|Hover|Tap|Press|"
    r"SelectOption|TextContent|InnerText|IsVisible)Async)"
    r"""\(\s*(?P<lit>@?["'`])"""
)
NTH_CHILD = re.compile(r":nth-(?:child|of-type)\b")
CLASS_TOKEN = re.compile(r"\.[A-Za-z_][\w-]*")
STRING_LITERAL = re.compile(
    r"""(?P<q>['"])(?P<body>(?:\\.|(?!(?P=q)).)*)(?P=q)|@(?P<vq>")(?P<vbody>(?:""|[^"])*)\""""
)


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="check-e2e-smells.py",
        description=(
            "Scan end-to-end test files and fail on hardcoded waits, "
            "skipped or focused tests, brittle selectors, and "
            "non-deterministic generators."
        ),
        epilog=(
            "Rules: hardcoded-wait (waitForTimeout, WaitForTimeoutAsync, "
            "Thread.Sleep, Task.Delay, setTimeout); skipped-or-focused-test "
            "(.skip, .only, .fixme, xit, fit, [Fact(Skip=...)], [Ignore], "
            "[Explicit]); brittle-selector (XPath, nth-child, deep class chains); "
            "non-deterministic (Math.random, Date.now, Guid.NewGuid, "
            "crypto.randomUUID, DateTime.Now, DateTime.UtcNow, new Random()). "
            "Output is file:line: rule. Exit 0 clean, 1 smells, 2 bad input."
        ),
    )
    parser.add_argument(
        "paths",
        nargs="+",
        help=(
            "End-to-end test files or folders. A folder is scanned for files "
            "under an e2e, playwright, end-to-end, or *.E2E folder, and for "
            "*.spec.* and *e2e* file names."
        ),
    )
    return parser.parse_args(argv)


def is_e2e_dir_name(name: str) -> bool:
    lowered = name.lower()
    return lowered in E2E_DIR_NAMES or lowered.endswith(".e2e")


def is_e2e_file(path: Path) -> bool:
    if path.suffix.lower() not in TEST_SUFFIXES:
        return False
    if any(is_e2e_dir_name(part) for part in path.parts):
        return True
    return bool(NAME_HINT.search(path.name) or NAME_HINT.search(str(path)))


def iter_files(paths: list[str]) -> tuple[list[Path], list[str]]:
    files: list[Path] = []
    errors: list[str] = []
    seen: set[Path] = set()

    for raw in paths:
        path = Path(raw)
        if not path.exists():
            errors.append(f"{raw}: path does not exist")
            continue
        if path.is_file():
            resolved = path.resolve()
            if resolved not in seen:
                seen.add(resolved)
                files.append(path)
            continue
        for root, dirnames, filenames in os.walk(path):
            dirnames[:] = [name for name in dirnames if name not in SKIP_DIRS]
            for name in filenames:
                candidate = Path(root) / name
                if not is_e2e_file(candidate):
                    continue
                resolved = candidate.resolve()
                if resolved in seen:
                    continue
                seen.add(resolved)
                files.append(candidate)
    files.sort(key=lambda item: str(item))
    return files, errors


def strip_line(line: str, open_state: str | None, suffix: str) -> tuple[str, str | None]:
    """Return code outside comments, and what is still open at the end of the line.

    open_state is "block" for an open block comment, "`" for an open template
    literal, or None. Only those two can span lines.
    """
    out: list[str] = []
    i = 0
    in_block = open_state == "block"
    in_str: str | None = "`" if open_state == "`" else None
    verbatim = False
    n = len(line)

    while i < n:
        ch = line[i]
        nxt = line[i + 1] if i + 1 < n else ""

        if in_block:
            if ch == "*" and nxt == "/":
                in_block = False
                i += 2
                continue
            i += 1
            continue

        if in_str is not None:
            out.append(ch)
            if verbatim:
                if ch == '"' and nxt == '"':
                    out.append(nxt)
                    i += 2
                    continue
                if ch == '"':
                    in_str = None
                    verbatim = False
                i += 1
                continue
            if ch == "\\" and nxt:
                out.append(nxt)
                i += 2
                continue
            if ch == in_str:
                in_str = None
            i += 1
            continue

        if suffix == ".cs" and ch == "@" and nxt == '"':
            in_str = '"'
            verbatim = True
            out.append(ch)
            out.append(nxt)
            i += 2
            continue

        if ch in ("'", '"', "`"):
            in_str = ch
            out.append(ch)
            i += 1
            continue

        if ch == "/" and nxt == "*":
            in_block = True
            i += 2
            continue

        if ch == "/" and nxt == "/":
            break

        out.append(ch)
        i += 1

    if in_block:
        return "".join(out), "block"
    if in_str == "`":
        return "".join(out), "`"
    return "".join(out), None


def selector_strings(code: str) -> list[str]:
    found: list[str] = []
    for call in SELECTOR_CALL.finditer(code):
        start = call.start("lit")
        if code[start] == "`":
            end = code.find("`", start + 1)
            found.append(code[start + 1 : end if end != -1 else len(code)])
            continue
        match = STRING_LITERAL.match(code, start)
        if match is None:
            continue
        body = match.group("body")
        if body is None:
            body = (match.group("vbody") or "").replace('""', '"')
        found.append(body)
    return found


def looks_like_xpath(value: str) -> bool:
    stripped = value.strip()
    if stripped.startswith("xpath="):
        return True
    if stripped.startswith("//") or stripped.startswith("(//"):
        return True
    if stripped.startswith(".//"):
        return True
    return False


def deep_class_chain(value: str) -> bool:
    classes = CLASS_TOKEN.findall(value)
    if len(classes) >= 3:
        return True
    if len(classes) >= 2 and (" " in value.strip() or ">" in value or "+" in value or "~" in value):
        return True
    return False


def findings_for_line(code: str) -> list[str]:
    rules: list[str] = []

    for rule, pattern in WAIT_PATTERNS:
        if pattern.search(code):
            rules.append(rule)
            break

    for rule, pattern in SKIP_PATTERNS:
        if pattern.search(code):
            rules.append(rule)
            break

    brittle = False
    if NTH_CHILD.search(code):
        brittle = True
    if any(pattern.search(code) for pattern in XPATH_PATTERNS):
        brittle = True
    for value in selector_strings(code):
        if looks_like_xpath(value) or NTH_CHILD.search(value) or deep_class_chain(value):
            brittle = True
            break
    if brittle:
        rules.append("brittle-selector")

    for rule, pattern in RANDOM_PATTERNS:
        if pattern.search(code):
            rules.append(rule)
            break

    # Keep rule order stable and unique.
    ordered = []
    for rule in (
        "hardcoded-wait",
        "skipped-or-focused-test",
        "brittle-selector",
        "non-deterministic",
    ):
        if rule in rules and rule not in ordered:
            ordered.append(rule)
    return ordered


def scan_file(path: Path) -> list[str]:
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError as exc:
        return [f"{path}:0: unreadable ({exc})"]

    findings: list[str] = []
    open_state: str | None = None
    suffix = path.suffix.lower()
    display = str(path)
    for number, line in enumerate(text.splitlines(), start=1):
        code, open_state = strip_line(line, open_state, suffix)
        if not code.strip():
            continue
        for rule in findings_for_line(code):
            findings.append(f"{display}:{number}: {rule}")
    return findings


def main(argv: list[str] | None = None) -> int:
    args = parse_args(sys.argv[1:] if argv is None else argv)
    files, errors = iter_files(args.paths)
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 2
    if not files:
        print("no end-to-end test files found in: " + " ".join(args.paths), file=sys.stderr)
        return 2

    findings: list[str] = []
    for path in files:
        findings.extend(scan_file(path))

    for finding in findings:
        print(finding)

    if findings:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
