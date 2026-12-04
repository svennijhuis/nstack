#!/usr/bin/env python3

import argparse
import difflib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
README = ROOT / "README.md"
SKILLS = ROOT / "skills"
START = "<!-- skills-table:start -->"
END = "<!-- skills-table:end -->"
SAY = re.compile(r"""(?i)\bSay\s+(?:"([^"\n]+)"|'([^'\n]+)')""")
NAME = re.compile(r"[a-z0-9-]+")


def fail(message):
    print(message, file=sys.stderr)
    raise SystemExit(1)


def read_readme():
    with README.open(encoding="utf-8", newline="") as handle:
        return handle.read()


def write_readme(text):
    with README.open("w", encoding="utf-8", newline="") as handle:
        handle.write(text)


def parse_value(path, key, raw):
    value = raw.strip()
    if value == "" or value[0] in ">|":
        fail(f"{path}: {key} must be a single-line value")
    if value[0] in "\"'":
        quote = value[0]
        if len(value) < 2 or not value.endswith(quote) or "\\" in value:
            fail(f"{path}: {key} has a quote the script cannot read")
        value = value[1:-1]
    return value


def frontmatter(path, text):
    if not text.startswith("---\n"):
        fail(f"{path}: starts without frontmatter")
    closing = "\n---\n"
    end = text.find(closing, 3)
    if end == -1 and text.endswith("\n---"):
        end = len(text) - 4
        closing = "\n---"
    if end == -1:
        fail(f"{path}: frontmatter does not close")
    fields = {}
    for line in text[4:end].split("\n"):
        if line == "":
            continue
        if line[0] in " \t":
            fail(f"{path}: indented frontmatter is not supported: {line.strip()}")
        if ":" not in line:
            fail(f"{path}: bad frontmatter line: {line}")
        key, raw = line.split(":", 1)
        key = key.strip()
        if key in fields:
            fail(f"{path}: duplicate frontmatter field {key}")
        if key == "trigger" and raw.strip() == "":
            fields[key] = ""
            continue
        fields[key] = parse_value(path, key, raw)
    return fields, text[end + len(closing) :]


def say_phrases(body):
    phrases = []
    for match in SAY.finditer(body):
        phrase = match.group(1) if match.group(1) is not None else match.group(2)
        if phrase not in phrases:
            phrases.append(phrase)
    return phrases


def trigger_phrase(path, fields, body):
    trigger = fields.get("trigger", "")
    phrases = say_phrases(fields.get("description", "") + "\n" + body)
    if trigger and phrases and any(phrase != trigger for phrase in phrases):
        fail(f"{path}: trigger is {trigger!r} but the skill also says {phrases!r}")
    if trigger:
        return trigger
    if len(phrases) > 1:
        fail(f"{path}: more than one Say phrase: {phrases!r}")
    if phrases:
        return phrases[0]
    return ""


def doc_link(name):
    if (ROOT / "docs" / "skills" / name / "README.md").is_file():
        return f"[README](docs/skills/{name}/README.md)"
    return f"[SKILL.md](skills/{name}/SKILL.md)"


def cell(text):
    return text.replace("|", "\\|").replace("\r", " ").replace("\n", " ").strip()


def md_row(values):
    return "| " + " | ".join(cell(value) for value in values) + " |"


def load_skills():
    paths = sorted(SKILLS.glob("*/SKILL.md"))
    if not paths:
        fail("no skills/*/SKILL.md files")
    skills = []
    for path in paths:
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")
        fields, body = frontmatter(rel, text)
        name = fields.get("name", "")
        description = fields.get("description", "")
        if name != path.parent.name:
            fail(f"{rel}: name is {name!r}, folder is {path.parent.name!r}")
        if NAME.fullmatch(name) is None:
            fail(f"{rel}: name must be lowercase letters, numbers, and hyphens")
        if description == "":
            fail(f"{rel}: missing description")
        if description[-1] not in ".?!":
            description += "."
        skills.append(
            {
                "name": name,
                "trigger": trigger_phrase(rel, fields, body),
                "what": f"{description} {doc_link(name)}.",
            }
        )
    return skills


def render_table(skills):
    show_say = any(skill["trigger"] for skill in skills)
    if show_say:
        lines = ["| Skill | Say | What it does |", "|---|---|---|"]
    else:
        lines = ["| Skill | What it does |", "|---|---|"]
    for skill in skills:
        name = f"`{skill['name']}`"
        if show_say:
            say = f'"{skill["trigger"]}"' if skill["trigger"] else ""
            lines.append(md_row([name, say, skill["what"]]))
        else:
            lines.append(md_row([name, skill["what"]]))
    return "\n".join(lines)


def line_bounds(text, marker):
    idx = text.find(marker)
    line_start = text.rfind("\n", 0, idx) + 1
    newline = text.find("\n", idx)
    if newline == -1:
        line = text[line_start:]
        newline = len(text)
    else:
        line = text[line_start:newline]
    if line != marker:
        fail(f"README.md marker must be alone on its line: {marker}")
    return line_start, newline


def splice(text, table):
    if text.count(START) != 1 or text.count(END) != 1:
        fail(f"README.md must contain {START} and {END} once each")
    start_at, _start_newline = line_bounds(text, START)
    end_at, end_newline = line_bounds(text, END)
    if end_at < start_at:
        fail("README.md skills table markers are out of order")
    before = text[:start_at]
    after = "" if end_newline == len(text) else text[end_newline + 1 :]
    return f"{before}{START}\n{table}\n{END}\n{after}"


def main():
    parser = argparse.ArgumentParser(
        description="Rewrite the skills table in README.md from skills/*/SKILL.md frontmatter."
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Exit 1 when README.md differs from the generated table.",
    )
    args = parser.parse_args()
    if not README.is_file():
        fail("README.md is missing")
    text = read_readme()
    updated = splice(text, render_table(load_skills()))
    if args.check:
        if updated != text:
            sys.stderr.writelines(
                difflib.unified_diff(
                    text.splitlines(keepends=True),
                    updated.splitlines(keepends=True),
                    fromfile="README.md",
                    tofile="README.md (generated)",
                )
            )
            print(
                "README.md skills table is stale. Run: python3 scripts/skills-table.py",
                file=sys.stderr,
            )
            raise SystemExit(1)
        return
    if updated == text:
        print("README.md already matches.")
        return
    write_readme(updated)
    print("Updated README.md")


if __name__ == "__main__":
    main()
