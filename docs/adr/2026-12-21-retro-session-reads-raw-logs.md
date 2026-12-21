# retro-session reads raw session logs, with no parser and no list of log locations

Status: Accepted
Date: 2026-12-21
Change: PR #61

## Decision

`retro-session` holds no scripts. The agent finds the session logs and reads them itself. The skill says only what to look for in a log, and to ask the person for the path when it cannot find one.

## Why

A parser and a list of log locations have to follow every harness's log format. The first review of the parser already found two formats it read wrong: Codex exit codes and Cursor transcripts. The agent can find and read a log without them.

## Rejected

- `scripts/digest.py`, a parser that turned a log into a timeline: it breaks on each new log format.
- A "Find the sessions" section that listed where each harness keeps its logs: it goes stale, and the agent can find the logs itself.
