#!/usr/bin/env python3
import json
import re
import shutil
import subprocess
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


def run_script_tests():
    if shutil.which("node") is None:
        return ["node is not installed: the script tests and the example checks did not run"]
    test_files = sorted(str(path) for path in SKILLS_FOLDER.glob("*/scripts/test/*.test.mjs"))
    result = subprocess.run(["node", "--test", *test_files], capture_output=True, text=True)
    if result.returncode == 0:
        return []
    failed = [line for line in result.stdout.splitlines() if line.lstrip().startswith("not ok")]
    return [f"script tests failed: {line.strip()}" for line in failed] or ["script tests failed"]


def run_state_flow_self_test():
    if shutil.which("java") is None:
        return ["java is not installed: the check-state-flow self-test did not run"]
    test_folder = SKILLS_FOLDER / "check-state-flow" / "scripts" / "test"
    result = subprocess.run(["java", "SelfTest.java", "."], cwd=test_folder, capture_output=True, text=True)
    return [] if result.returncode == 0 else [f"check-state-flow self-test failed: {result.stdout.strip().splitlines()[-1:]}"]


def check_examples():
    problems = []
    ready_check = SKILLS_FOLDER / "tech-design" / "scripts" / "ready-check.mjs"
    for design in sorted((REPO_ROOT / "examples" / "tech-design").glob("*/")):
        result = subprocess.run(["node", str(ready_check), str(design)], capture_output=True, text=True)
        if result.returncode != 0:
            problems.append(f"{relative(design)}: ready-check fails: {result.stdout.strip()}")
    scope_file = REPO_ROOT / "examples" / "code-audit" / "scope.json"
    if scope_file.exists():
        problems += check_example_scope(json.loads(scope_file.read_text(encoding="utf-8")))
    return problems


def check_example_scope(scope):
    problems = []
    totals = scope["totals"]
    if totals["changedLines"] != totals["linesInParts"]:
        problems.append("examples/code-audit/scope.json: not every changed line is in a part")
    for part in scope["parts"]:
        if part["bytes"] > scope["partBytes"]:
            problems.append(f"examples/code-audit/scope.json: {part['id']} is over the part budget")
    return problems


def collect_problems():
    skill_folders = sorted(path for path in SKILLS_FOLDER.iterdir() if path.is_dir())
    problems = []
    for folder in skill_folders:
        problems += check_skill_frontmatter(folder)
    for markdown_file in tracked_markdown_files():
        problems += check_relative_links(markdown_file)
    problems += check_readme_lists_every_skill(skill_folders)
    problems += check_manifest_names()
    if shutil.which("node") is not None:
        problems += check_examples()
    problems += run_script_tests()
    problems += run_state_flow_self_test()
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
