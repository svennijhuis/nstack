# CI guardrail

The workflow scans the pull request diff with `scripts/scan-test-and-config-diff.py`. It installs nothing, builds nothing, and needs only `python3` from the runner image. Adding tests and assertions is never flagged, so test-first work passes.

## What the scanner flags

| Kind | Severity | What it looks for |
| --- | --- | --- |
| skip-or-focus | high | Added in a test file: `it.skip`, `describe.only`, `test.fixme`, `it.skipIf`, `xit(`, `fit(`, `pytest.mark.skip`, `pytest.mark.xfail`, `skipTest(`, `@Disabled`, `@Ignore`, `[Ignore]`, `[Fact(Skip=...)]`, `t.Skip(`, `#[ignore]` |
| deleted-assertions | high | Fewer assertions in a test file than before: `expect(`, `assert...(`, a line that starts with `assert `, `Assert.X(`, `assert.X(`, `require.X(`, `.should`, `t.Error(`, `t.Fatal(`. Comment lines do not count. Deleting a test file counts. |
| lowered-coverage | high | A coverage minimum set lower in a coverage config, such as `branches`, `lines`, `fail_under`, `--cov-fail-under`, or coverlet `Threshold` |
| loosened-config | high | A TypeScript `strict`, `noImplicit*`, or `noUnused*` set to `false`; an ESLint rule set to `off` or `0`; `continue-on-error: true` in a workflow; .NET `Nullable` disable, `TreatWarningsAsErrors` false, or `NoWarn` |
| guard-changed | high | An edit to the scanner or this workflow once they exist |
| verify-step-removed | high | Fewer `run_step` lines in `scripts/verify-fast.sh` |
| loosened-assertion | medium | In a test file that lost an assertion: an added `toBeTruthy()`, `toBeDefined()`, `expect.anything()`, `toBeGreaterThan(0)`, `assert True`, `assertIsNotNone(` and the like |
| suppression | medium | Added `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `# noqa`, `# type: ignore`, `pylint: disable`, `//nolint`, `#pragma warning disable` |
| flaky-wait | medium | Added in a test file: `waitForTimeout`, `Thread.Sleep`, `Task.Delay`, `sleep(` |

A test file is a file under `test/`, `tests/`, `__tests__/`, `spec/`, or `specs/`, or named `*.test.*`, `*.spec.*`, `test_*.py`, `*_test.py`, `*_test.go`, `*_spec.rb`, or `*Test.java` and the like.

`--fail-on high` (the default) exits 1 on any high finding; medium findings print but pass. `--fail-on medium` fails on both. `--fail-on none` never fails. Exit 2 means a usage or git error.

## Label override

When a pull request weakens a test on purpose, such as a test refactor or an agreed removal, add the label `allow-test-refactor`. The job still runs and passes, so a required check stays green.

## `.github/workflows/test-tamper-guard.yml`

```yaml
name: test-tamper-guard

on:
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    timeout-minutes: 2
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - name: Scan test and config diff
        if: ${{ !contains(github.event.pull_request.labels.*.name, 'allow-test-refactor') }}
        env:
          BASE_SHA: ${{ github.event.pull_request.base.sha }}
        run: python3 scripts/scan-test-and-config-diff.py --base "$BASE_SHA" --fail-on high
```

## Local run

```sh
python3 scripts/scan-test-and-config-diff.py --base origin/main   # working tree against the merge base
python3 scripts/scan-test-and-config-diff.py --staged             # the index against HEAD
python3 scripts/scan-test-and-config-diff.py --diff-file change.diff --fail-on none
```

With no source flag it scans the working tree against `HEAD`. Untracked files are not in a git diff; `git add` them first.
