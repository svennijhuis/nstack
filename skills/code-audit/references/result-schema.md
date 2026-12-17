# Result schema

`scripts/gate.mjs` reads these files. A file that does not follow this shape fails the gate.

## Runner result

One file per runner: `results/<letter>-<id>.json`, such as `A-p2.json`, `F-m1.json`, `D-survey.json`, `D-r1.json`.

```json
{
  "auditor": "A",
  "part": "p2",
  "runner": "subagent",
  "runner_name": "the name the tool gave it, or null",
  "context_read": true,
  "nothing_to_check": null,
  "findings": [
    {
      "id": "A-p2-1",
      "where": { "file": "src/orders/place.js", "line": 42, "end_line": 48, "symbol": "placeOrder" },
      "what": "the problem",
      "why": "the rule it breaks",
      "check": "principle-functions rule 2",
      "scenario": "the input, call, or order of events that goes wrong",
      "importance": "medium",
      "visual": null,
      "state_flow": null
    }
  ],
  "not_checked": [{ "item": "the rule or file", "reason": "why" }]
}
```

- `part`: the part id (`p1`), the pass id of auditor F (`m1`), `survey` for auditor D's survey, or the resource id (`r1`) of a resource runner.
- `runner`: `session`, `subagent`, or `inline`.
- `context_read`: auditors A, B, C, and E only. `true` once the runner read every entry of its part's context in the scope file. A runner that could not read an entry names it under `not_checked` and still sets `true` for the rest.
- `nothing_to_check`: `null`, or the reason. With a reason, `findings` is empty.
- `where`: `line` and `end_line` are lines at the head of the change, or at the base for a deleted file. Give `symbol` when there is no line.
- `visual`: Mermaid text, or `null`. Always `null` for auditor D.
- `state_flow`: auditor D only: `{ "resource": "order", "path": 3, "boxes": ["paid", "refunded"] }`, with `path` `null` for a `NEVER` goal. `null` for every other auditor.
- `importance`: `high`, `medium`, `low`, or `question`.

The survey of auditor D adds `"resources": [{ "id": "r1", "name": "order" }]`, one entry per resource the change writes, and has no findings.

## Report

`report.json`, written by the orchestrator after Merge:

```json
{
  "rows": [
    { "importance": "high", "ids": ["A-p2-1", "E-p2-3"], "where": "src/orders/place.js:42-48", "what": "the merged problem" }
  ]
}
```

Every finding id from every result is in exactly one row. A row's importance is the highest of its proven findings, or `question` when every finding it holds is `question`.
