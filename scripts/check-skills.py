#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SKILLS_FOLDER = REPO_ROOT / "skills"
MARKDOWN_LINK = re.compile(r"\]\(([^)\s]+)\)")
EXTERNAL_LINK_PREFIXES = ("http://", "https://", "mailto:", "#")
FENCED_CODE_BLOCK = re.compile(r"```.*?```", re.DOTALL)
INLINE_CODE = re.compile(r"`[^`\n]*`")


class CheckFailure(Exception):
    pass


def read_frontmatter(skill_file):
    text = skill_file.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        raise CheckFailure(f"{relative(skill_file)}: no frontmatter at the top")
    closing = text.find("\n---\n", 4)
    if closing == -1:
        raise CheckFailure(f"{relative(skill_file)}: frontmatter is not closed")
    return parse_frontmatter_fields(text[4:closing])


def parse_frontmatter_fields(block):
    fields = {}
    for line in block.splitlines():
        key, separator, value = line.partition(":")
        if separator and not line.startswith((" ", "\t")):
            fields[key.strip()] = value.strip()
    return fields


def check_skill_frontmatter(skill_folder):
    skill_file = skill_folder / "SKILL.md"
    if not skill_file.is_file():
        return [f"{relative(skill_folder)}: no SKILL.md"]
    fields = read_frontmatter(skill_file)
    problems = []
    if fields.get("name") != skill_folder.name:
        problems.append(f"{relative(skill_file)}: name is {fields.get('name')!r}, folder is {skill_folder.name!r}")
    if not fields.get("description"):
        problems.append(f"{relative(skill_file)}: no description")
    return problems


def links_in(markdown_file):
    text = markdown_file.read_text(encoding="utf-8")
    text_without_code = INLINE_CODE.sub("", FENCED_CODE_BLOCK.sub("", text))
    return MARKDOWN_LINK.findall(text_without_code)


def check_relative_links(markdown_file):
    problems = []
    for target in links_in(markdown_file):
        if target.startswith(EXTERNAL_LINK_PREFIXES):
            continue
        path_part = target.split("#", 1)[0]
        linked_path = (markdown_file.parent / path_part).resolve()
        if not linked_path.exists():
            problems.append(f"{relative(markdown_file)}: broken link {target}")
        elif leaves_its_skill_folder(markdown_file, linked_path):
            problems.append(f"{relative(markdown_file)}: link {target} leaves the skill folder, so it breaks when the skill is copied alone")
    return problems


def leaves_its_skill_folder(markdown_file, linked_path):
    file_parts = markdown_file.relative_to(REPO_ROOT).parts
    if file_parts[0] != "skills":
        return False
    skill_folder = SKILLS_FOLDER / file_parts[1]
    return not linked_path.is_relative_to(skill_folder)


def check_readme_lists_every_skill(skill_folders):
    readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
    return [
        f"README.md: skill {folder.name} is not in the skills table"
        for folder in skill_folders
        if f"| `{folder.name}` |" not in readme
    ]


def check_manifest_names():
    manifests = [REPO_ROOT / "plugin.json", REPO_ROOT / ".claude-plugin" / "plugin.json"]
    problems = []
    for manifest in manifests:
        try:
            name = json.loads(manifest.read_text(encoding="utf-8")).get("name")
        except (OSError, json.JSONDecodeError) as error:
            problems.append(f"{relative(manifest)}: cannot read it: {error}")
            continue
        if name != "nstack":
            problems.append(f"{relative(manifest)}: name is {name!r}, expected 'nstack'")
    return problems


def relative(path):
    return path.relative_to(REPO_ROOT).as_posix()


def tracked_markdown_files():
    return sorted(
        path for path in REPO_ROOT.rglob("*.md")
        if ".git" not in path.relative_to(REPO_ROOT).parts
    )


def collect_problems():
    skill_folders = sorted(path for path in SKILLS_FOLDER.iterdir() if path.is_dir())
    problems = []
    for folder in skill_folders:
        problems += check_skill_frontmatter(folder)
    for markdown_file in tracked_markdown_files():
        problems += check_relative_links(markdown_file)
    problems += check_readme_lists_every_skill(skill_folders)
    problems += check_manifest_names()
    return problems


def main():
    try:
        problems = collect_problems()
    except CheckFailure as failure:
        problems = [str(failure)]
    for problem in problems:
        print(problem)
    if problems:
        print(f"{len(problems)} problem(s)")
        return 1
    print("all skill checks pass")
    return 0


if __name__ == "__main__":
    sys.exit(main())
