# scope-change

Owner: Sven Nijhuis

## Summary

A script splits any change into parts that each fit one reviewer, so every changed line is reviewed with what is around it. Reviewers of large pull requests gain a complete review instead of a stop. It is measured by the coverage map: changed lines equal lines in parts. The approver is asked to accept the split order and the context each part gets.

## Context and scope

The code audit and the security review read one change at a time. Today the security review stops when the change is larger than its packet budget, and the code audit lets the model decide how to split. Inside the boundary: the scope script, the gate that checks its coverage, and the commits it builds for the security packet. Outside: the security packet script itself, which nstack does not edit.

## Goals and non-goals

Goals:

- Every changed line of a code file is in exactly one part.
- Every part carries its context, and a part plus its context fits the budget.
- The same change gives the same parts every time.

Non-goals:

- Ranking files by size or churn: a one-line change can be the bug.
- Reviewing lockfiles, binaries, generated, or vendored files: they are named, not reviewed, because they are not code a person wrote.

## Decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Split order | Module, then file, then function, then line range | Keeps related code together as long as it fits |
| Context | Whole function, border lines, callers, callees, imports | A bug often sits next to the changed lines |
| Security parts | One pair of commits per part | The packet script takes commits, not paths |
| Ranking | None | A one-line change can be the bug |

## Actors

n/a: a script with no users or permissions of its own.

## Requirements

| ID | When | Response, starting with MUST | Number source |
| --- | --- | --- | --- |
| R-001 | WHEN a change is scoped | MUST put every changed line of every reviewed file in exactly one part | |
| R-002 | WHEN a part plus its context is larger than the part budget | MUST split the part again, down to a line range | |
| R-003 | WHEN a part is a line range of a function | MUST give it the first line of the function and 20 lines across each border | decided |
| R-004 | IF a file is a lockfile, binary, generated, or vendored | MUST leave it out and name it with that reason | |
| R-005 | WHEN commits are built for the parts | MUST make the diff of each pair exactly the lines of its part, at the line numbers of the head | |

## Design

### Overview

The script reads the change with git, groups the changed lines by module, and packs them into parts under a byte budget. Each part lists its context. The coverage map ties every changed line to its part.

### Context

n/a: no outside system; git is the only tool it calls.

### Boundaries and contracts

The output is one JSON document: the files, the parts with their context, the coverage map, and one plan per auditor.

### Data model

n/a: no stored data.

### Flows

Scope, then split, then the gate checks coverage after the reviewers return.

### State

n/a: the script keeps no state between runs.

## Failure modes

n/a: a git error stops the script with exit status 2 and the error text.

## Dependencies

n/a: no outside system.

## Alternatives

| Option | Why it lost |
| --- | --- |
| Do nothing | The security review stops on a large change |
| Keep the 24 largest files, as the walkthrough skill does | Drops changed lines without review |

## Cross-cutting

n/a: a local script with no network, data, or users.

## Assumptions and risks

| Statement | Owner | Consequence if wrong | How it is checked |
| --- | --- | --- | --- |
| Git finds the enclosing function in most languages | Sven Nijhuis | A part gets a smaller function context | The function span falls back to the changed lines |

## Acceptance criteria

| ID | Covers | Given | When | Then | Test | Technique |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | R-001, R-004 | a change of 60 small files, a lockfile, and a generated file | the change is scoped | all 60 files are in parts and the other two are named | unit | data |
| AC-002 | R-002, R-003 | a change to a function of 3000 lines | the change is scoped with a small budget | the function is split in line ranges, each with the function's first line and its borders | unit | data |
| AC-003 | R-005 | a scoped change | commits are built | each pair's diff holds exactly its part's lines at the head's line numbers | unit | data |

## Open questions

None.

## Sign-off

| Approver | Date | Verdict |
| --- | --- | --- |
| Sven Nijhuis | - | pending |
