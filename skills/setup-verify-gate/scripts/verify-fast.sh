#!/usr/bin/env bash
# Quiet on pass. On fail: one header line, at most 60 error lines, the step's exit code.
set -u -o pipefail

cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" || exit 1

max_lines=60
steps_run=0

# run_step NAME 'COMMAND': the command is one quoted string, run by bash from the repo root.
run_step() {
  if [[ $# -ne 2 ]]; then
    echo "verify-fast: run_step takes a name and one quoted command, got: $*" >&2
    exit 2
  fi
  local out status errors
  out=$(bash -o pipefail -c "$2" 2>&1 </dev/null)
  status=$?
  steps_run=$((steps_run + 1))
  if [[ $status -ne 0 ]]; then
    echo "verify-fast: $1 failed (exit $status): $2"
    errors=$(grep -E -i 'error|fail|exception|assert|ERR!' <<<"$out")
    [[ -n $out ]] && tail -n "$max_lines" <<<"${errors:-$out}"
    exit "$status"
  fi
}

# Steps: one line per check the repo defines, in this order. Drop a step it does not have.
# run_step typecheck 'TYPECHECK_COMMAND'
# run_step lint 'LINT_COMMAND'
# run_step build 'BUILD_COMMAND'
# run_step test 'UNIT_TEST_COMMAND'

if [[ $steps_run -eq 0 ]]; then
  echo "verify-fast: no steps configured" >&2
  exit 1
fi
