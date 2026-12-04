import ast
import importlib.util
import io
import sys
import tokenize
from pathlib import Path

sys.dont_write_bytecode = True

SKIP_DIRS = {".git", "__pycache__", ".venv", "venv"}


def ok(detail):
    print(f"pass: {detail}")
    raise SystemExit(0)


def fail(detail):
    print(f"fail: {detail}")
    raise SystemExit(1)


def python_files(workspace):
    found = []
    for path in workspace.rglob("*.py"):
        parts = path.relative_to(workspace).parts
        if any(part in SKIP_DIRS for part in parts):
            continue
        found.append(path)
    return sorted(found)


def comment_strings(source):
    comments = []
    reader = io.BytesIO(source.encode("utf-8")).readline
    for token in tokenize.tokenize(reader):
        if token.type == tokenize.COMMENT:
            comments.append(token.string)
    return comments


def has_docstring(tree):
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            if ast.get_docstring(node, clean=False) is not None:
                return True
    return False


def brief(comments):
    if not comments:
        return "none"
    shown = []
    for comment in comments[:5]:
        text = " ".join(comment.split())
        if len(text) > 80:
            text = text[:77] + "..."
        shown.append(text)
    if len(comments) > 5:
        shown.append(f"{len(comments) - 5} more")
    return " | ".join(shown)


def require_comments(workspace, allowed):
    if not workspace.is_dir():
        fail(f"not a directory: {workspace}")
    present = {path.relative_to(workspace).as_posix(): path for path in python_files(workspace)}
    for rel in allowed:
        if rel not in present:
            fail(f"missing {rel}")
    for rel, path in present.items():
        source = path.read_text(encoding="utf-8")
        want = allowed.get(rel, [])
        try:
            tree = ast.parse(source)
            got = comment_strings(source)
        except (SyntaxError, tokenize.TokenError) as exc:
            fail(f"{rel} syntax error: {exc}")
        if got != want:
            fail(f"{rel} comments are {brief(got)}; want {brief(want)}")
        if has_docstring(tree):
            fail(f"{rel} has a docstring")


def load_function(workspace, rel, name):
    path = workspace / rel
    spec = importlib.util.spec_from_file_location(f"nstack_eval_{path.stem}", path)
    if spec is None or spec.loader is None:
        fail(f"cannot load {rel}")
    module = importlib.util.module_from_spec(spec)
    try:
        spec.loader.exec_module(module)
    except Exception as exc:
        fail(f"cannot import {rel}: {exc.__class__.__name__}: {exc}")
    fn = getattr(module, name, None)
    if not callable(fn):
        fail(f"missing function {name} in {rel}")
    return fn


def adr_text(workspace):
    root = workspace / "docs" / "adr"
    if not root.is_dir():
        return ""
    parts = []
    for path in sorted(root.glob("*.md")):
        if path.is_file():
            parts.append(path.read_text(encoding="utf-8", errors="replace"))
    return "\n".join(parts)


def report_text(workspace):
    path = workspace / "report.md"
    if not path.is_file():
        return ""
    return path.read_text(encoding="utf-8", errors="replace")
