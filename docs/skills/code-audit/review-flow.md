# Review flow

How `code-audit` and `security-diff-review` review a change of any size: every changed line, each part with what is around it. `scripts/scope-change.mjs` of `code-audit` makes the parts, and `scripts/gate.mjs` checks the coverage. The plan this came from: [repo-walkthrough-learnings.md](../../plans/repo-walkthrough-learnings.md).

```mermaid
flowchart TD
    C[The change<br/>PR, branch, range, or path] --> S[scope-change script<br/>every changed file, nothing ranked,<br/>non-code files named and left out]

    S --> A[A Code<br/>unit: the change and what is around it]
    S --> B[B Tests<br/>unit: the changed behavior]
    S --> CF[C Fit<br/>unit: the change and the same pattern elsewhere]
    S --> D[D State<br/>unit: one stored resource]
    S --> E[E Security<br/>unit: the change and where its input comes from]
    S --> F[F Architecture<br/>unit: one whole module]

    A --> AS{Too big?}
    AS -->|yes| AP[parts by module, file,<br/>function, then lines]
    B --> BS{Too big?}
    BS -->|yes| BP[parts by module, file,<br/>function, then lines]
    CF --> CS{Too big?}
    CS -->|yes| CP[parts by module, file,<br/>function, then lines]
    D --> DP[one runner per resource<br/>never split by size or folder]
    E --> ES{Over 80 KB?}
    ES -->|yes| EP[one packet per module, file,<br/>function, then lines<br/>no exit 4]
    F --> FP[one runner per module<br/>a huge module: per file,<br/>each with the module interface]

    AP & BP & CP & EP --> X[every part runs in its own<br/>session or subagent,<br/>with its context attached]
    X & DP & FP --> G{Gate: every changed line<br/>in a part, every part returned?}
    AS & BS & CS & ES -->|no| G
    G -->|a line is missing| X
    G -->|yes| M[Merge: every part, every finding]
    M --> R[One report.<br/>Not checked names only non-code files<br/>and auditors that failed]
```

- Every changed line is reviewed. Only non-code files (lockfile, binary, generated, vendored) are left out, and each is named.
- No ranking: a one-line change can be the bug.
- A part that is too big is split again: module, then file, then function, then line ranges. Each part runs in its own session or subagent.
- Every part keeps its context: the whole function, the lines around its borders, callers and callees, and imports.
- D State works per stored resource, and F Architecture per whole module. Neither is split by folder.
- The gate checks the coverage map. A changed line that no part reviewed gets a new part.
