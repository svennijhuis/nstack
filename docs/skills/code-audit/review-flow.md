# Review flow

How `code-audit` and `security-diff-review` review a change of any size: every changed line, each part with what is around it. `scripts/scope-change.mjs` of `code-audit` makes the parts, and `scripts/gate.mjs` checks the results. The plan this came from: [repo-walkthrough-learnings.md](../../plans/repo-walkthrough-learnings.md).

```mermaid
flowchart TD
    C[The change<br/>PR, branch, range, or path] --> S[scope-change script<br/>every changed file, nothing ranked,<br/>non-code files named and left out]
    S --> P[Parts that each fit one runner:<br/>module, file, function, then line ranges.<br/>Each part lists its context:<br/>whole function, border lines,<br/>callers and callees, imports]
    S --> MP[Passes for F:<br/>one whole module each,<br/>a huge module: groups of files<br/>with the module interface]

    P --> A[A Code: one runner per part]
    P --> B[B Tests: one runner per part]
    P --> CF[C Fit: one runner per part]
    P --> E[E Security: one runner per part<br/>security-diff-review part mode,<br/>one packet per part, no exit 4]
    MP --> F[F Architecture: one runner per pass]
    S --> DS[D State: one survey runner<br/>lists the stored resources]
    DS --> DR[D State: one runner per resource<br/>never split by size or folder]

    A & B & CF & E & F & DR --> G{Results gate:<br/>every runner returned,<br/>every finding well formed?}
    G -->|a runner failed| RR[Run that runner once more]
    RR --> G2{Gate again}
    G2 -->|fails a second time| NC[Runner goes under<br/>not checked runners,<br/>its findings stay]
    G2 -->|passes| M
    G -->|yes| M[Merge: every finding in one row,<br/>one file per row]
    NC --> M
    M --> RG{Report gate:<br/>every id in one row,<br/>right importance?}
    RG -->|no| M
    RG -->|yes| R[One report.<br/>Coverage line, findings,<br/>state flow, things not checked]
```

- Every changed line is reviewed. Only non-code files (lockfile, binary, generated, vendored) are left out, and each is named.
- No ranking: a one-line change can be the bug.
- A part that is too big is split again: module, then file, then function, then line ranges. Each runner is a new session, else a subagent, else the orchestrator itself, one after another.
- Every part keeps its context: the whole function, the lines around its borders, callers and callees, and imports. Callers that do not fit get extra parts of their own.
- D State works per stored resource, and F Architecture per whole module. Neither is split by folder.
- The scope file has a coverage map: every changed line is in exactly one part. A runner that fails the gate twice is named in the report, never silently dropped.
