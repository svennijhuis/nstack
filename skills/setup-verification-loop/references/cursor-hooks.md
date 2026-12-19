# Cursor hooks

Write these files after the person confirms the setup plan. Merge into an existing `.cursor/hooks.json`: add the hook entries, leave every other key. The file uses `"version": 1`. Both hooks set `"failClosed": true`, so a crash, timeout, or invalid response blocks the action. Scripts need `python3` on `PATH`. Make the script executable.

`preToolUse` covers write tools. `beforeShellExecution` covers shell commands that rewrite a test file. Both call the same script. A change to a test file is denied unless `ALLOW_TEST_EDITS=1` is set.

A shell command can still rewrite a file in a way this hook does not see. Keep the CI guardrail in [ci-guardrail.md](ci-guardrail.md).

## `.cursor/hooks.json`

```json
{
  "version": 1,
  "hooks": {
    "preToolUse": [
      {
        "command": ".cursor/hooks/protect-tests.sh",
        "matcher": "Write|StrReplace|Delete",
        "failClosed": true
      }
    ],
    "beforeShellExecution": [
      {
        "command": ".cursor/hooks/protect-tests.sh",
        "failClosed": true
      }
    ]
  }
}
```

## `.cursor/hooks/protect-tests.sh`

The script reads either a `preToolUse` payload (`tool_name`, `tool_input`) or a `beforeShellExecution` payload (`command`). On allow it prints `{"permission":"allow"}` and exits 0. On deny it prints a deny object and exits 2.

```bash
#!/usr/bin/env bash
# Block unauthorized test-file edits. failClosed hooks need JSON on stdout.
set -euo pipefail

allow() {
  printf '%s\n' '{"permission":"allow"}'
  exit 0
}

deny() {
  local message="$1"
  if command -v python3 >/dev/null 2>&1; then
    python3 -c 'import json,sys; print(json.dumps({"permission":"deny","user_message":sys.argv[1],"agent_message":sys.argv[1]}))' "$message"
  else
    printf '%s\n' '{"permission":"deny","user_message":"protect-tests: python3 is required.","agent_message":"protect-tests: python3 is required."}'
  fi
  exit 2
}

if [[ "${ALLOW_TEST_EDITS:-}" == "1" ]]; then
  allow
fi

if ! command -v python3 >/dev/null 2>&1; then
  deny "protect-tests: python3 is required to read the hook input."
fi

input=$(cat)
result=$(printf '%s' "$input" | python3 -c '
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

def emit(kind, message=""):
    print(kind)
    if message:
        print(message)

if os.environ.get("ALLOW_TEST_EDITS") == "1":
    emit("allow")
    sys.exit(0)

raw = sys.stdin.read()
try:
    payload = json.loads(raw) if raw.strip() else {}
except json.JSONDecodeError:
    emit("deny", "protect-tests: hook input was not JSON. Refusing the call.")
    sys.exit(0)

tool = payload.get("tool_name") or ""
tool_input = payload.get("tool_input") or {}
command = payload.get("command") or tool_input.get("command") or ""

paths = []
if tool in ("Write", "StrReplace", "Delete", "Edit", "MultiEdit") or (
    not command and (tool_input.get("path") or tool_input.get("file_path"))
):
    paths.append(
        tool_input.get("path")
        or tool_input.get("file_path")
        or tool_input.get("filePath")
        or ""
    )
elif command and WRITE_RE.search(command):
    paths.extend(paths_in_command(command))

for path in paths:
    if is_test_path(path):
        emit(
            "deny",
            "protect-tests: blocked a change to test file %s. "
            "Fix the production code, or set ALLOW_TEST_EDITS=1 for an intentional test edit."
            % norm(path),
        )
        sys.exit(0)

emit("allow")
')

decision=$(printf '%s\n' "$result" | head -n 1)
message=$(printf '%s\n' "$result" | tail -n +2)

if [[ "$decision" == "deny" ]]; then
  deny "${message:-protect-tests: blocked a test file change.}"
fi

if [[ "$decision" != "allow" ]]; then
  deny "protect-tests: hook produced no decision. Refusing the call."
fi

allow
```

## Override

`ALLOW_TEST_EDITS=1` in the environment of the hook process allows the edit. Tell the person to set it in the session environment when they ask for a test refactor. Do not write the value into a tracked file.

## Check

After writing the files:

```sh
bash -n .cursor/hooks/protect-tests.sh
```

Then send a `preToolUse` payload for a test path and confirm deny plus exit 2, and the same payload with `ALLOW_TEST_EDITS=1` and confirm allow plus exit 0.
