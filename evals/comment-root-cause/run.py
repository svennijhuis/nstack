#!/usr/bin/env python3

import argparse
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SUITE = Path(__file__).resolve().parent
SKILL = ROOT / "skills" / "comment-root-cause" / "SKILL.md"
HEADING = re.compile(r"^(#{1,6})\s+(\S.*?)\s*$")
CLI_ALIASES = {
    "claude": "claude",
    "codex": "codex",
    "cursor": "cursor",
    "cursor-agent": "cursor",
    "agent": "cursor",
}


def split_frontmatter(text):
    if text.startswith("---\n"):
        end = text.find("\n---\n", 3)
        if end != -1:
            return text[: end + 5], text[end + 5 :]
    return "", text


def section_spans(body):
    lines = body.splitlines(keepends=True)
    marks = []
    for index, line in enumerate(lines):
        match = HEADING.match(line.rstrip("\r\n"))
        if match:
            marks.append((index, len(match.group(1)), match.group(2).strip()))
    spans = []
    preamble_end = marks[0][0] if marks else len(lines)
    if preamble_end > 0 and "".join(lines[:preamble_end]).strip():
        spans.append(("preamble", 0, preamble_end))
    for index, (line_index, level, name) in enumerate(marks):
        end = len(lines)
        for later_index, later_level, _later_name in marks[index + 1 :]:
            if later_level <= level:
                end = later_index
                break
        spans.append((name, line_index, end))
    return lines, spans


def section_names(skill):
    _frontmatter, body = split_frontmatter(skill)
    _lines, spans = section_spans(body)
    return [name for name, _start, _end in spans]


def resolve_section(spans, section):
    wanted = re.sub(r"^#{1,6}\s+", "", section.strip()).strip()
    exact = [span for span in spans if span[0] == wanted]
    if len(exact) == 1:
        return exact[0]
    folded = [span for span in spans if span[0].lower() == wanted.lower()]
    if len(folded) == 1:
        return folded[0]
    names = ", ".join(span[0] for span in spans)
    raise ValueError(f"unknown section {section!r}. Sections: {names}")


def ablate(skill, section):
    frontmatter, body = split_frontmatter(skill)
    lines, spans = section_spans(body)
    _name, start, end = resolve_section(spans, section)
    return frontmatter + "".join(lines[:start] + lines[end:])


def read_skill():
    return SKILL.read_text(encoding="utf-8").replace("\r\n", "\n")


def build_prompt(task_prompt, skill_text):
    task = task_prompt.strip() + "\n"
    if skill_text is None:
        prompt = task
    else:
        prompt = "The comment-root-cause skill follows.\n\n" + skill_text.strip() + "\n\n" + task
    if prompt.startswith("-"):
        raise ValueError("prompt must not start with '-'")
    return prompt


def usage_total(usage):
    pairs = (("input_tokens", "output_tokens"), ("inputTokens", "outputTokens"))
    for left, right in pairs:
        if left in usage or right in usage:
            total = 0
            saw = False
            for key in (left, right):
                value = usage.get(key)
                if isinstance(value, (int, float)) and not isinstance(value, bool):
                    total += int(value)
                    saw = True
            return total if saw else None
    return None


def json_objects(text):
    try:
        return [json.loads(text)]
    except json.JSONDecodeError:
        pass
    objects = []
    for line in text.splitlines():
        piece = line.strip()
        if not piece:
            continue
        try:
            objects.append(json.loads(piece))
        except json.JSONDecodeError:
            continue
    if objects:
        return objects
    start = text.find("{")
    if start == -1:
        return []
    try:
        value, _end = json.JSONDecoder().raw_decode(text, start)
    except json.JSONDecodeError:
        return []
    return [value]


def parse_metrics(stdout):
    text = stdout.strip()
    if not text:
        return None, None
    tokens = 0
    saw_tokens = False
    seconds = None
    for obj in json_objects(text):
        if not isinstance(obj, dict):
            continue
        usage = obj.get("usage")
        if isinstance(usage, dict):
            total = usage_total(usage)
            if total is not None:
                tokens += total
                saw_tokens = True
        for key in ("duration_ms", "durationMs"):
            value = obj.get(key)
            if isinstance(value, (int, float)) and not isinstance(value, bool):
                seconds = float(value) / 1000.0 if seconds is None else max(seconds, float(value) / 1000.0)
    return (tokens if saw_tokens else None), seconds


def median(values):
    nums = sorted(value for value in values if value is not None)
    if not nums:
        return None
    mid = len(nums) // 2
    if len(nums) % 2:
        return nums[mid]
    return (nums[mid - 1] + nums[mid]) / 2


def format_seconds(value):
    if value is None:
        return "n/a"
    return f"{value:.1f}"


def format_tokens(value):
    if value is None:
        return "n/a"
    if abs(value - round(value)) < 1e-9:
        return str(int(round(value)))
    return f"{value:.1f}"


def command_for(cli, binary, prompt, workspace, model):
    if cli == "claude":
        cmd = [
            binary,
            "--print",
            "--output-format",
            "json",
            "--disable-slash-commands",
            "--dangerously-skip-permissions",
        ]
    elif cli == "codex":
        cmd = [
            binary,
            "exec",
            "--json",
            "--ephemeral",
            "--sandbox",
            "workspace-write",
            "--skip-git-repo-check",
        ]
    elif cli == "cursor":
        cmd = [
            binary,
            "--print",
            "--force",
            "--trust",
            "--output-format",
            "json",
            "--workspace",
            str(workspace),
        ]
    else:
        raise AssertionError(cli)
    if model:
        cmd.extend(["--model", model])
    cmd.append(prompt)
    return cmd


def normalize_cli(value):
    key = value.strip().lower()
    if key not in CLI_ALIASES:
        raise SystemExit("cli must be claude, codex, or cursor")
    return CLI_ALIASES[key]


def binary_names(cli):
    if cli == "claude":
        return ["claude"]
    if cli == "codex":
        return ["codex"]
    if cli == "cursor":
        return ["cursor-agent", "agent"]
    raise AssertionError(cli)


def require_binary(cli):
    for name in binary_names(cli):
        found = shutil.which(name)
        if found:
            return found
    joined = " or ".join(binary_names(cli))
    raise SystemExit(f"missing {joined} on PATH")


def default_cli():
    env = os.environ.get("NSTACK_EVAL_CLI", "").strip()
    if env:
        return normalize_cli(env)
    for cli in ("claude", "codex", "cursor"):
        if any(shutil.which(name) for name in binary_names(cli)):
            return cli
    raise SystemExit("set --cli or NSTACK_EVAL_CLI to claude, codex, or cursor")


def task_dirs(selected):
    tasks_root = SUITE / "tasks"
    found = [path for path in sorted(tasks_root.iterdir()) if (path / "grade.py").is_file()]
    if not found:
        raise SystemExit(f"no tasks in {tasks_root}")
    if not selected:
        return found
    by_name = {path.name: path for path in found}
    missing = [name for name in selected if name not in by_name]
    if missing:
        known = ", ".join(by_name)
        raise SystemExit(f"unknown task {', '.join(missing)}. Tasks: {known}")
    return [by_name[name] for name in selected]


def prepare_workspace(fixture):
    dest = Path(tempfile.mkdtemp(prefix="nstack-eval-"))
    shutil.copytree(fixture, dest, dirs_exist_ok=True)
    git = ["git", "-C", str(dest)]

    def g(*args):
        subprocess.run([*git, *args], check=True, capture_output=True, text=True)

    g("init", "-q")
    hooks = dest / ".git" / "nstack-eval-hooks"
    hooks.mkdir()
    g("config", "user.email", "eval@nstack.local")
    g("config", "user.name", "nstack-eval")
    g("config", "commit.gpgsign", "false")
    g("config", "core.hooksPath", str(hooks))
    g("add", "-A")
    g("commit", "-q", "-m", "fixture")
    return dest


def run_cli(cmd, workspace, timeout):
    started = time.perf_counter()
    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    proc = subprocess.Popen(
        cmd,
        cwd=workspace,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
        start_new_session=True,
        env=env,
    )
    timed_out = False
    try:
        stdout, stderr = proc.communicate(timeout=timeout)
    except subprocess.TimeoutExpired as timed:
        timed_out = True
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        try:
            stdout, stderr = proc.communicate(timeout=5)
        except subprocess.TimeoutExpired as still:
            stdout = still.stdout or timed.stdout or ""
            stderr = still.stderr or timed.stderr or "timed out and the process kept running"
            try:
                proc.wait(timeout=1)
            except subprocess.TimeoutExpired:
                pass
    wall = time.perf_counter() - started
    return proc.returncode, stdout or "", stderr or "", wall, timed_out


def grade_workspace(grade_py, workspace):
    env = os.environ.copy()
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    proc = subprocess.run(
        [sys.executable, str(grade_py), str(workspace)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
    )
    line = proc.stdout.strip().splitlines()[-1] if proc.stdout.strip() else ""
    passed = proc.returncode == 0 and line.startswith("pass:")
    if passed:
        detail = line[len("pass:") :].strip()
        reason = line
    elif line:
        detail = line[len("fail:") :].strip() if line.startswith("fail:") else line
        reason = line
    else:
        detail = "no grader output"
        reason = proc.stderr.strip().splitlines()[-1] if proc.stderr.strip() else "no grader output"
    return passed, detail, reason


def cli_note(returncode, stderr, timed_out):
    if timed_out:
        return "timeout"
    if returncode not in (0, None):
        err = stderr.strip().splitlines()
        if err:
            return f"cli exit {returncode}: {err[-1][:200]}"
        return f"cli exit {returncode}"
    return ""


def canonical_section(skill, section):
    _frontmatter, body = split_frontmatter(skill)
    _lines, spans = section_spans(body)
    name, _start, _end = resolve_section(spans, section)
    return name


def variant_prompts(task_prompt, skill, section):
    name = canonical_section(skill, section)
    return [
        ("no skill", build_prompt(task_prompt, None)),
        ("full skill", build_prompt(task_prompt, skill)),
        (f"minus {name}", build_prompt(task_prompt, ablate(skill, name))),
    ]


def summarize(task, variant, results):
    passed = sum(1 for item in results if item["passed"])
    total = len(results)
    return {
        "task": task,
        "variant": variant,
        "passed": str(passed),
        "runs": str(total),
        "rate": f"{passed / total:.2f}" if total else "n/a",
        "seconds": format_seconds(median([item["seconds"] for item in results])),
        "tokens": format_tokens(median([item["tokens"] for item in results])),
    }


def detail_line(task, variant, results):
    counts = {}
    order = []
    for item in results:
        key = f"pass {item['detail']}" if item["passed"] else "fail"
        if key not in counts:
            order.append(key)
            counts[key] = 0
        counts[key] += 1
    parts = [f"{key} {counts[key]}" for key in order]
    return f"{task} / {variant}: " + ", ".join(parts)


def render_report(cli, binary, section, runs, rows, details, failures):
    lines = [
        "# comment-root-cause",
        "",
        f"CLI: {cli} (`{binary}`)",
        f"Section removed: {section}",
        f"Runs per variant: {runs}",
        "",
        "| Task | Variant | Passed | Runs | Pass rate | Median seconds | Median tokens |",
        "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for row in rows:
        lines.append(
            "| {task} | {variant} | {passed} | {runs} | {rate} | {seconds} | {tokens} |".format(**row)
        )
    lines.extend(
        [
            "",
            "Seconds are the CLI duration when it reports one, otherwise wall clock. Tokens are input plus output when the CLI reports them.",
            "",
            "If removing a section does not lower the pass rate, that section is a candidate to delete. If it does, keep the section, or turn it into a check. Use this only for `--cli claude`. `codex` and `cursor` also load an installed copy of the skill, so a flat pass rate is not a reason to delete the section.",
            "",
            "## Details",
            "",
        ]
    )
    lines.extend(f"- {item}" for item in details)
    lines.extend(["", "## Failures", ""])
    if failures:
        lines.extend(f"- {item}" for item in failures)
    else:
        lines.append("None.")
    lines.append("")
    return "\n".join(lines)


def execute_variant(task, label, prompt, binary, cli, model, runs, timeout, keep):
    results = []
    failures = []
    for index in range(1, runs + 1):
        print(f"{task.name} / {label} / {index}/{runs}", file=sys.stderr)
        workspace = prepare_workspace(task / "fixture")
        try:
            cmd = command_for(cli, binary, prompt, workspace, model)
            returncode, stdout, stderr, wall, timed_out = run_cli(cmd, workspace, timeout)
            tokens, cli_seconds = parse_metrics(stdout)
            passed, detail, reason = grade_workspace(task / "grade.py", workspace)
            note = cli_note(returncode, stderr, timed_out)
            if note:
                reason = f"{reason} ({note})"
            record = {
                "passed": passed,
                "detail": detail,
                "reason": reason,
                "seconds": cli_seconds if cli_seconds is not None else wall,
                "tokens": tokens,
            }
            results.append(record)
            if not passed:
                failures.append(f"{task.name} / {label} / run {index}: {reason}")
            if keep:
                print(workspace, file=sys.stderr)
        finally:
            if not keep:
                shutil.rmtree(workspace, ignore_errors=True)
    return results, failures


def main():
    parser = argparse.ArgumentParser(description="Run comment-root-cause evals and print a pass-rate table.")
    parser.add_argument("--cli", help="claude, codex, or cursor. Defaults to NSTACK_EVAL_CLI or the first CLI on PATH.")
    parser.add_argument("--section", help="Skill section to remove in the third variant.")
    parser.add_argument("--n", type=int, default=5, help="Runs per variant. Default 5.")
    parser.add_argument("--tasks", nargs="*", help="Task names. Default all.")
    parser.add_argument("--timeout", type=int, default=300, help="Seconds per CLI run. Default 300.")
    parser.add_argument("--model", help="Model flag passed through to the CLI.")
    parser.add_argument("--out", help="Also write the markdown table to this path.")
    parser.add_argument("--keep", action="store_true", help="Leave the temporary repos in place.")
    parser.add_argument("--list-sections", action="store_true", help="Print skill section names and exit.")
    args = parser.parse_args()

    skill = read_skill()
    if args.list_sections:
        for name in section_names(skill):
            print(name)
        return
    if not args.section:
        raise SystemExit("pass --section, or --list-sections to see names")
    if args.n < 1:
        raise SystemExit("--n must be at least 1")
    if args.timeout < 1:
        raise SystemExit("--timeout must be at least 1")
    try:
        section = canonical_section(skill, args.section)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc

    cli = normalize_cli(args.cli) if args.cli else default_cli()
    binary = require_binary(cli)
    if shutil.which("git") is None:
        raise SystemExit("missing git on PATH")

    rows = []
    details = []
    failures = []
    for task in task_dirs(args.tasks):
        task_prompt = (task / "prompt.txt").read_text(encoding="utf-8")
        for label, prompt in variant_prompts(task_prompt, skill, section):
            results, variant_failures = execute_variant(
                task, label, prompt, binary, cli, args.model, args.n, args.timeout, args.keep
            )
            rows.append(summarize(task.name, label, results))
            details.append(detail_line(task.name, label, results))
            failures.extend(variant_failures)

    report = render_report(cli, binary, section, args.n, rows, details, failures)
    sys.stdout.write(report)
    if args.out:
        Path(args.out).write_text(report, encoding="utf-8")


if __name__ == "__main__":
    main()
