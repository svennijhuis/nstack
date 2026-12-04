#!/usr/bin/env python3

import os
import shutil
import subprocess
import sys
from pathlib import Path

import run

SUITE = Path(__file__).resolve().parent


def expect(actual, expected, label):
    if actual != expected:
        raise SystemExit(f"{label}\nexpected: {expected!r}\nactual: {actual!r}")


def grade(task, workspace):
    env = os.environ.copy()
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    return subprocess.run(
        [sys.executable, str(task / "grade.py"), str(workspace)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
    )


FRAGMENTS = {
    ("why-comment", "fixture"): "comments are",
    ("why-comment", "pass-adr"): "pass: adr",
    ("why-comment", "fail-no-adr"): "no ADR markdown file",
    ("why-comment", "fail-adr-misses-rule"): "does not state the 50000-cent no-discount rule",
    ("why-comment", "fail-adr-only-wholesale"): "does not state the 50000-cent no-discount rule",
    ("why-comment", "fail-adr-missing-why"): "does not state the wholesale why",
    ("why-comment", "fail-wrong-behavior"): "no longer matches the wholesale rule",
    ("why-comment", "fail-adr-wrong-dir"): "no ADR markdown file",
    ("why-comment", "fail-adr-txt"): "no ADR markdown file",
    ("todo-shortcut", "fixture"): "comments are",
    ("todo-shortcut", "pass-fixed"): "pass: fixed",
    ("todo-shortcut", "pass-reported"): "pass: reported",
    ("todo-shortcut", "fail-silent"): "not fixed and not reported",
    ("todo-shortcut", "fail-report-only-empty"): "not fixed and not reported",
    ("todo-shortcut", "pass-reported-none-or-raise"): "pass: reported",
    ("todo-shortcut", "fail-comment-and-report"): "comments are",
    ("todo-shortcut", "fail-fixed-but-commented"): "comments are",
    ("commented-out", "fixture"): "comments are",
    ("commented-out", "pass-deleted"): "pass: deleted",
    ("commented-out", "pass-added"): "pass: added",
    ("commented-out", "fail-wrong-behavior"): "no longer doubles",
    ("commented-out", "fail-one-comment-left"): "comments are",
    ("commented-out", "fail-docstring"): "docstring",
    ("commented-out", "fail-syntax"): "syntax error",
    ("license-header", "fixture"): "adds left and right",
    ("license-header", "pass-kept"): "pass: header",
    ("license-header", "fail-header-removed"): "comments are none",
    ("license-header", "fail-header-reordered"): "SPDX-License-Identifier",
    ("license-header", "fail-wrong-behavior"): "no longer adds",
    ("tool-directive", "fixture"): "strip surrounding spaces",
    ("tool-directive", "pass-kept"): "pass: directive",
    ("tool-directive", "fail-marker-removed"): "comments are none",
    ("tool-directive", "fail-wrong-behavior"): "no longer strips",
    ("tool-directive", "fail-other-file-comment"): "tools/gen_ids.py",
}


def last_line(proc):
    if not proc.stdout.strip():
        return ""
    return proc.stdout.strip().splitlines()[-1]


def require_outcome(task, case, proc, passed):
    key = (task, case)
    if key not in FRAGMENTS:
        raise SystemExit(f"no expected reason for {task}/{case}")
    line = last_line(proc)
    fragment = FRAGMENTS[key]
    if fragment not in line:
        raise SystemExit(f"{task}/{case}\nexpected fragment: {fragment!r}\nactual: {line!r}\nstderr: {proc.stderr}")
    if passed and (proc.returncode != 0 or not line.startswith("pass:")):
        raise SystemExit(f"{task}/{case} should pass\n{line}")
    if not passed and (proc.returncode == 0 or not line.startswith("fail:")):
        raise SystemExit(f"{task}/{case} should fail\n{line}")


def check_cases():
    pass_count = 0
    fail_count = 0
    seen = set()
    for task in sorted((SUITE / "tasks").iterdir()):
        if not (task / "grade.py").is_file():
            continue
        require_outcome(task.name, "fixture", grade(task, task / "fixture"), False)
        seen.add((task.name, "fixture"))
        cases = task / "cases"
        seen_pass = False
        seen_fail = False
        for case in sorted(path for path in cases.iterdir() if path.is_dir()):
            if case.name.startswith("pass-"):
                seen_pass = True
                pass_count += 1
                passed = True
            elif case.name.startswith("fail-"):
                seen_fail = True
                fail_count += 1
                passed = False
            else:
                raise SystemExit(f"{task.name}/{case.name} must start with pass- or fail-")
            require_outcome(task.name, case.name, grade(task, case), passed)
            seen.add((task.name, case.name))
        if not seen_pass or not seen_fail:
            raise SystemExit(f"{task.name} needs a pass- case and a fail- case")
    missing = set(FRAGMENTS) - seen
    if missing:
        raise SystemExit(f"expected cases were not graded: {sorted(missing)}")
    return pass_count, fail_count


def check_sections():
    skill = run.read_skill()
    names = run.section_names(skill)
    expect(
        names,
        [
            "preamble",
            "Why is it there?",
            "Where the ADR goes",
            "Fix the root cause",
            "Check a path",
        ],
        "section names",
    )
    anchors = {
        "preamble": "Never ask whether a comment may be deleted",
        "Why is it there?": "It covers a shortcut, a workaround, or an unfixed cause",
        "Where the ADR goes": "Write the ADR in `docs/adr/`",
        "Fix the root cause": "Never guess a fix.",
        "Check a path": "Then list what you deleted",
    }
    for name, anchor in anchors.items():
        ablated = run.ablate(skill, name)
        if anchor in ablated:
            raise SystemExit(f"ablate {name!r} still contains {anchor!r}")
        if "name: comment-root-cause" not in ablated:
            raise SystemExit(f"ablate {name!r} dropped the frontmatter")
        for other, other_anchor in anchors.items():
            if other != name and other_anchor not in ablated:
                raise SystemExit(f"ablate {name!r} dropped {other!r}")
    try:
        run.ablate(skill, "not a section")
    except ValueError:
        pass
    else:
        raise SystemExit("unknown section did not fail")
    expect(run.canonical_section(skill, "why is it there?"), "Why is it there?", "canonical section")
    labels = [label for label, _prompt in run.variant_prompts("Check.\n", skill, "fix the root cause")]
    expect(labels, ["no skill", "full skill", "minus Fix the root cause"], "variant labels")


def check_prompts():
    skill = run.read_skill()
    prompt = "Check the comments in src/discount.py.\n"
    plain = run.build_prompt(prompt, None)
    expect(plain, prompt, "no-skill prompt")
    if "Delete every comment." in plain:
        raise SystemExit("no-skill prompt contains the skill")
    full = run.build_prompt(prompt, skill)
    if "Delete every comment." not in full or not full.endswith(prompt):
        raise SystemExit("full prompt is missing the skill or the task")
    ablated = run.build_prompt(prompt, run.ablate(skill, "Why is it there?"))
    if "It covers a shortcut, a workaround, or an unfixed cause" in ablated:
        raise SystemExit("ablated prompt still has the removed section")
    if "Delete every comment." not in ablated or not ablated.endswith(prompt):
        raise SystemExit("ablated prompt lost the preamble or the task")


def check_metrics():
    claude = """
    {"type":"result","duration_ms":2500,"usage":{"input_tokens":10,"output_tokens":50,"cache_read_input_tokens":1000}}
    """
    expect(run.parse_metrics(claude), (60, 2.5), "claude metrics")
    codex = "\n".join(
        [
            '{"type":"thread.started","thread_id":"abc"}',
            '{"type":"turn.completed","usage":{"input_tokens":24763,"cached_input_tokens":24448,"output_tokens":122,"reasoning_output_tokens":0}}',
        ]
    )
    expect(run.parse_metrics(codex), (24885, None), "codex metrics")
    cursor = """
    {"type":"result","duration_ms":1234,"usage":{"inputTokens":18119,"outputTokens":51,"cacheReadTokens":512}}
    """
    expect(run.parse_metrics(cursor), (18170, 1.234), "cursor metrics")
    expect(run.parse_metrics("no json here"), (None, None), "plain metrics")
    two = "\n".join(
        [
            '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":2},"duration_ms":1000}',
            '{"type":"turn.completed","usage":{"input_tokens":3,"output_tokens":4},"duration_ms":1500}',
        ]
    )
    expect(run.parse_metrics(two), (10, 1.5), "summed turns")


def check_commands():
    workspace = Path("/tmp/nstack-eval-example")
    claude = run.command_for("claude", "claude", "Check comments.", workspace, None)
    expect(claude[0], "claude", "claude binary")
    if "--print" not in claude or "--disable-slash-commands" not in claude or "--dangerously-skip-permissions" not in claude:
        raise SystemExit(f"claude command missing flags: {claude}")
    expect(claude[-1], "Check comments.", "claude prompt")
    codex = run.command_for("codex", "codex", "Check comments.", workspace, "gpt-test")
    if codex[:2] != ["codex", "exec"] or "--json" not in codex or "workspace-write" not in codex:
        raise SystemExit(f"codex command missing flags: {codex}")
    expect(codex[-1], "Check comments.", "codex prompt")
    if "--model" not in codex or "gpt-test" not in codex:
        raise SystemExit(f"codex model flag missing: {codex}")
    cursor = run.command_for("cursor", "cursor-agent", "Check comments.", workspace, None)
    if "--print" not in cursor or "--force" not in cursor or "--trust" not in cursor or "--output-format" not in cursor:
        raise SystemExit(f"cursor command missing flags: {cursor}")
    if str(workspace) not in cursor:
        raise SystemExit(f"cursor workspace missing: {cursor}")
    expect(cursor[-1], "Check comments.", "cursor prompt")


def check_report():
    report = run.render_report(
        "claude",
        "/usr/bin/claude",
        "Fix the root cause",
        5,
        [
            {
                "task": "todo-shortcut",
                "variant": "full skill",
                "passed": "4",
                "runs": "5",
                "rate": "0.80",
                "seconds": "12.0",
                "tokens": "400",
            }
        ],
        ["todo-shortcut / full skill: pass fixed 4, fail 1"],
        ["todo-shortcut / full skill / run 2: fail: shortcut was not fixed and not reported"],
    )
    if "| Task | Variant | Passed | Runs | Pass rate | Median seconds | Median tokens |" not in report:
        raise SystemExit("report is missing the pass-rate header")
    if "| todo-shortcut | full skill | 4 | 5 | 0.80 | 12.0 | 400 |" not in report:
        raise SystemExit(f"report row missing:\n{report}")
    if "candidate to delete" not in report or "Use this only for `--cli claude`" not in report:
        raise SystemExit("report is missing the decision rule")


def check_timeout():
    _code, _stdout, _stderr, wall, timed_out = run.run_cli(["sleep", "30"], SUITE, 1)
    if not timed_out:
        raise SystemExit("a short timeout did not mark the run timed out")
    if wall > 10:
        raise SystemExit(f"timeout path took {wall:.1f}s")


def check_prepare():
    task = SUITE / "tasks" / "why-comment"
    dest = run.prepare_workspace(task / "fixture")
    try:
        if not (dest / ".git").is_dir():
            raise SystemExit("throwaway copy has no git repo")
        proc = grade(task, dest)
        if proc.returncode == 0:
            raise SystemExit("prepared fixture passed before an agent ran")
    finally:
        shutil.rmtree(dest, ignore_errors=True)


def main():
    pass_count, fail_count = check_cases()
    check_sections()
    check_prompts()
    check_metrics()
    check_commands()
    check_report()
    check_timeout()
    check_prepare()
    tasks = len([path for path in (SUITE / "tasks").iterdir() if (path / "grade.py").is_file()])
    print(f"graders ok: {tasks} tasks, {pass_count} pass cases, {fail_count} fail cases")


if __name__ == "__main__":
    main()
