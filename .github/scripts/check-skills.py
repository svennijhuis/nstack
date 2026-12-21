"""Fail when a skill's name does not match its folder, or a relative link or anchor is broken.

Usage: python3 -I .github/scripts/check-skills.py <repo root>
Reads skills/**, docs/**, and README.md. Links inside fenced code blocks are skipped.
"""

import os
import re
import sys

LINK = re.compile(r"\]\(([^)\s]+)\)")
HEADING = re.compile(r"^#+\s+(.*)")
NAME = re.compile(r"^name:\s*(\S+)", re.MULTILINE)


def prose_lines(path):
    fenced = False
    with open(path, encoding="utf-8") as file:
        for number, line in enumerate(file, 1):
            if line.lstrip().startswith("```"):
                fenced = not fenced
                continue
            if not fenced:
                yield number, line


def anchors(path):
    found = set()
    for _, line in prose_lines(path):
        match = HEADING.match(line)
        if match:
            text = re.sub(r"[^\w\- ]", "", match.group(1).strip().lower())
            found.add(text.replace(" ", "-"))
    return found


def markdown_files(root):
    yield os.path.join(root, "README.md")
    for top in ("skills", "docs"):
        for folder, _, names in os.walk(os.path.join(root, top)):
            for name in names:
                if name.endswith(".md"):
                    yield os.path.join(folder, name)


def problems_in(path):
    folder = os.path.dirname(path)
    if os.path.basename(path) == "SKILL.md":
        with open(path, encoding="utf-8") as file:
            match = NAME.search(file.read())
        if not match or match.group(1) != os.path.basename(folder):
            yield f"{path}:1: name is {match and match.group(1)}, folder is {os.path.basename(folder)}"
    for number, line in prose_lines(path):
        for target in LINK.findall(line):
            if target.startswith(("http://", "https://", "mailto:")):
                continue
            file_part, _, anchor = target.partition("#")
            target_path = os.path.normpath(os.path.join(folder, file_part)) if file_part else path
            if not os.path.exists(target_path):
                yield f"{path}:{number}: broken link {target}"
            elif anchor and target_path.endswith(".md") and anchor not in anchors(target_path):
                yield f"{path}:{number}: broken anchor {target}"


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    problems = [p for path in markdown_files(sys.argv[1]) if os.path.exists(path) for p in problems_in(path)]
    print("\n".join(problems) or "No problems.")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
