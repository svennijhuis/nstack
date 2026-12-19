# Claude Code hooks

Write these files after the person confirms the setup plan. Merge into an existing `.claude/settings.json`: add the hook entries, leave every other key. Scripts need `python3` on `PATH`. Make each script executable.

`PreToolUse` on `Edit|Write|MultiEdit` and on `Bash` blocks a change to a test file unless `ALLOW_TEST_EDITS=1` is set. The block exits 2 and writes a clear message to stderr. The `Stop` hook runs `bash scripts/verify-fast.sh` and blocks the first stop when that command does not exit 0. When `stop_hook_active` is true, the hook allows the stop so a still-red run can be reported.

A shell command can still rewrite a file in a way this hook does not see. Keep the CI guardrail in [ci-guardrail.md](ci-guardrail.md).

## `.claude/settings.json`

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/protect-tests.sh"
          }
        ]
      },
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/protect-tests.sh"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/verify-on-stop.sh",
            "timeout": 600
          }
        ]
      }
    ]
  }
}
```

## `.claude/hooks/protect-tests.sh`

```bash
#!/usr/bin/env bash
# Block unauthorized test-file edits. Exit 2 with a message on stderr.
set -euo pipefail

if [[ "${ALLOW_TEST_EDITS:-}" == "1" ]]; then
  exit 0
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "protect-tests: python3 is required to read the hook input." >&2
  exit 2
fi

input=$(cat)
printf '%s' "$input" | python3 -c '
import json, os, re, sys

TEST_DIR_NAMES = {"test", "tests", "__tests__", "spec", "specs"}
TEST_FILE_RES = (
    re.compile(r"\.(?:test|spec)\.[^.]+$", re.I),
    re.compile(r"(?:^|/)test_[^/]+\.py$", re.I),
    re.compile(r"_test\.(?:py|go)$", re.I),
    re.compile(r"Tests?\.(?:java|cs|kt|kts)$"),
)
WRITE_RE = re.compile(
    r"(?:^|[\s;|&])(?:rm|mv|cp|install|truncate|tee|dd)\b"
    r"|sed\s+-i"
    r"|perl\s+-p?i"
    r"|>>?"
    r"|git\s+(?:checkout|restore|apply|rm)\b"
)

def norm(path):
    return (path or "").replace("\\", "/")

def is_test_path(path):
    path = norm(path)
    if not path:
        return False
    parts = [p for p in path.split("/") if p]
    if any(part.lower() in TEST_DIR_NAMES for part in parts[:-1]):
        return True
    name = parts[-1] if parts else path
    return any(rx.search(path) or rx.search(name) for rx in TEST_FILE_RES)

def paths_in_command(command):
    return re.findall(r"[A-Za-z0-9_./\\-]+\.[A-Za-z0-9]+", command or "")

def deny(message):
    sys.stderr.write(message + "\n")
    sys.exit(2)

raw = sys.stdin.read()
try:
    payload = json.loads(raw) if raw.strip() else {}
except json.JSONDecodeError:
    deny("protect-tests: hook input was not JSON. Refusing the call.")

if os.environ.get("ALLOW_TEST_EDITS") == "1":
    sys.exit(0)

tool = payload.get("tool_name") or ""
tool_input = payload.get("tool_input") or {}

if tool in ("Edit", "Write", "MultiEdit"):
    path = tool_input.get("file_path") or tool_input.get("path") or ""
    if is_test_path(path):
        deny(
            "protect-tests: blocked a change to test file %s. "
            "Fix the production code, or set ALLOW_TEST_EDITS=1 for an intentional test edit."
            % norm(path)
        )
    sys.exit(0)

if tool == "Bash":
    command = tool_input.get("command") or ""
    if WRITE_RE.search(command):
        for path in paths_in_command(command):
            if is_test_path(path):
                deny(
                    "protect-tests: blocked a shell write to test file %s. "
                    "Fix the production code, or set ALLOW_TEST_EDITS=1 for an intentional test edit."
                    % norm(path)
                )
    sys.exit(0)

sys.exit(0)
'
```

## `.claude/hooks/verify-on-stop.sh`

```bash
#!/usr/bin/env bash
# Keep the agent working until verify-fast.sh exits 0.
# When stop_hook_active is true, allow the stop so a still-red run can be reported.
set -euo pipefail

input=$(cat)
if printf '%s' "$input" | python3 -c 'import json,sys
raw = sys.stdin.read()
try:
    payload = json.loads(raw) if raw.strip() else {}
except json.JSONDecodeError:
    payload = {}
sys.exit(0 if payload.get("stop_hook_active") else 1)'; then
  echo "verify-on-stop: verify is still red; stop_hook_active is set, so this stop is allowed." >&2
  exit 0
fi

root=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
script="$root/scripts/verify-fast.sh"

if [[ ! -f "$script" ]]; then
  echo "verify-on-stop: scripts/verify-fast.sh is missing. Restore it and run it before you finish." >&2
  exit 2
fi

set +e
output=$(bash "$script" 2>&1)
status=$?
set -e

if [[ $status -ne 0 ]]; then
  {
    echo "verify-on-stop: bash scripts/verify-fast.sh exited $status. Fix the failure before you finish."
    if [[ -n "$output" ]]; then
      printf '%s\n' "$output"
    fi
  } >&2
  exit 2
fi

exit 0
```

## Override

`ALLOW_TEST_EDITS=1` in the environment of the hook process allows the edit. Tell the person to set it in the session environment when they ask for a test refactor. Do not write the value into a tracked file.

## Check

After writing the files:

```sh
bash -n .claude/hooks/protect-tests.sh
bash -n .claude/hooks/verify-on-stop.sh
```

Then send a `PreToolUse` payload for a test path and confirm exit 2, and the same payload with `ALLOW_TEST_EDITS=1` and confirm exit 0.
