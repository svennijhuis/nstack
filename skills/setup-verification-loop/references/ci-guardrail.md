# CI guardrail

Local hooks stop the common edit tools. They do not see every shell rewrite: a here-doc, a language one-liner, or a script the agent writes and then runs can change a test file without matching the hook's write patterns. The pull request still has a diff. This workflow scans that diff on GitHub Actions with no dependency install and no build, so a bypass of the local hook still fails the check.

The job uses `fetch-depth: 0` so the base commit is present, runs `python3` from the runner image, and finishes in under 15 seconds on a normal pull request. The scanner is `scripts/scan-test-and-config-diff.py`, copied from this skill. It uses only the Python 3 standard library.

## What the scanner reports

| Kind | Severity | What it looks for |
| --- | --- | --- |
| skip or focus | high | Added `.skip`, `.only`, `.fixme`, `[Fact(Skip=...)]`, `pytest.mark.skip`, `t.Skip` in a test file |
| deleted assertions | high | Net deleted `expect(`, `Assert.`, `assert `, `should(`, or `.should` in a test file |
| loosened config | high | `tsconfig` `strict: false`, `Directory.Build.props` nullable disable, `TreatWarningsAsErrors` false, `<NoWarn>`, an ESLint rule set to `off`, GitHub Actions `continue-on-error: true` |
| flaky wait | medium | Added `waitForTimeout`, `Thread.Sleep`, `Task.Delay`, `time.sleep` in a test file |
| suppression | medium | Added `@ts-ignore`, `@ts-nocheck`, `eslint-disable`, `#pragma warning disable`, `# noqa` |

`--fail-on high` exits 1 on any high finding. Medium findings print and do not fail that run. `--fail-on medium` fails on high or medium. `--fail-on none` never fails.

## Label override

Add the pull request label `allow-test-refactor` when the change is an intentional test rewrite. The workflow still runs, skips the scan, and exits 0, so a required check stays green.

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

      - name: Honor allow-test-refactor
        if: contains(github.event.pull_request.labels.*.name, 'allow-test-refactor')
        run: echo "allow-test-refactor is set; skip the scan"

      - name: Scan test and config diff
        if: ${{ !contains(github.event.pull_request.labels.*.name, 'allow-test-refactor') }}
        run: |
          python3 scripts/scan-test-and-config-diff.py \
            --base "${{ github.event.pull_request.base.sha }}" \
            --fail-on high
```

Copy the scanner to `scripts/scan-test-and-config-diff.py` and mark it executable. Do not add `npm install`, `dotnet restore`, or any other restore step to this workflow.

## Local run

```sh
python3 scripts/scan-test-and-config-diff.py --base origin/main --fail-on high
python3 scripts/scan-test-and-config-diff.py --staged --fail-on high
python3 scripts/scan-test-and-config-diff.py --diff-file /tmp/change.diff --fail-on none
```
