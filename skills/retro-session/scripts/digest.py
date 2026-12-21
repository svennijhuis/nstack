#!/usr/bin/env python3
"""Turn one session log (Claude Code or Codex JSONL) into a short timeline.

Usage: python3 -I digest.py <session.jsonl> [--full]

Prints a header (session id, branch, folder, start and end time) and one line
per event: human prompts (also those sent mid-turn), interrupts and rejected tool calls, skill calls, tool
calls, and tool errors. Tool output is left out unless it is an error. --full
keeps long text instead of cutting it at 300 characters.
"""

import json
import sys

LIMIT = 300
INTERRUPT_MARKS = ("[Request interrupted", "The user doesn't want to proceed")


def cut(text, full):
    text = " ".join(str(text).split())
    return text if full or len(text) <= LIMIT else text[:LIMIT] + " ..."


def text_of(content):
    if isinstance(content, str):
        return content
    parts = []
    for item in content or []:
        if isinstance(item, dict) and item.get("type") in ("text", "input_text", "output_text"):
            parts.append(item.get("text", ""))
    return "\n".join(parts)


def tool_line(name, arguments):
    if name == "Skill" and isinstance(arguments, dict):
        return "SKILL " + str(arguments.get("skill")) + " " + str(arguments.get("args") or "")
    if isinstance(arguments, dict):
        brief = arguments.get("command") or arguments.get("file_path") or arguments.get("pattern") \
            or arguments.get("description") or json.dumps(arguments)
    else:
        brief = arguments
    return "TOOL " + str(name) + ": " + str(brief)


def claude_events(entry):
    kind = entry.get("type")
    content = (entry.get("message") or {}).get("content")
    attachment = entry.get("attachment") or {}
    if kind == "attachment" and attachment.get("type") == "queued_command":
        yield "HUMAN (mid-turn)", text_of(attachment.get("prompt"))
        return
    if kind == "user":
        if isinstance(content, str):
            if entry.get("isMeta"):
                return
            label = "INTERRUPT" if content.startswith(INTERRUPT_MARKS) else "HUMAN"
            yield label, content
            return
        for item in content or []:
            if item.get("type") == "tool_result" and item.get("is_error"):
                body = text_of(item.get("content")) if not isinstance(item.get("content"), str) else item["content"]
                label = "REJECTED" if body.startswith(INTERRUPT_MARKS) else "TOOL ERROR"
                yield label, body
            elif item.get("type") == "text" and not entry.get("isMeta"):
                label = "INTERRUPT" if item.get("text", "").startswith(INTERRUPT_MARKS) else "HUMAN"
                yield label, item.get("text", "")
    elif kind == "assistant":
        for item in content or []:
            if item.get("type") == "tool_use":
                yield "", tool_line(item.get("name"), item.get("input"))
            elif item.get("type") == "text" and item.get("text", "").strip():
                yield "AGENT", item["text"]


def codex_events(entry):
    payload = entry.get("payload") or {}
    kind = payload.get("type")
    if kind == "message" and payload.get("role") == "user":
        text = text_of(payload.get("content"))
        if not text.lstrip().startswith("<"):
            yield "HUMAN", text
    elif kind == "message" and payload.get("role") == "assistant":
        yield "AGENT", text_of(payload.get("content"))
    elif kind in ("function_call", "custom_tool_call"):
        arguments = payload.get("arguments") or payload.get("input")
        try:
            arguments = json.loads(arguments)
        except (TypeError, ValueError):
            pass
        yield "", tool_line(payload.get("name"), arguments)
    elif kind in ("function_call_output", "custom_tool_call_output"):
        output = str(payload.get("output", ""))
        if '"exit_code":0' not in output.replace(" ", "") and ("error" in output.lower() or "exit_code" in output):
            yield "TOOL ERROR", output


def main():
    arguments = [a for a in sys.argv[1:] if a != "--full"]
    full = "--full" in sys.argv
    if len(arguments) != 1:
        sys.exit(__doc__)
    header = {}
    lines = []
    with open(arguments[0], encoding="utf-8") as log:
        for raw in log:
            try:
                entry = json.loads(raw)
            except ValueError:
                continue
            stamp = entry.get("timestamp", "")
            if stamp:
                header.setdefault("start", stamp)
                header["end"] = stamp
            meta = entry.get("payload") if entry.get("type") == "session_meta" else entry
            for key, field in (("session", "sessionId"), ("session", "id"), ("branch", "gitBranch"), ("folder", "cwd")):
                if isinstance(meta, dict) and meta.get(field) and key not in header:
                    header[key] = meta[field]
            git = (meta or {}).get("git") if isinstance(meta, dict) else None
            if isinstance(git, dict) and git.get("branch"):
                header.setdefault("branch", git["branch"])
            events = codex_events(entry) if "payload" in entry else claude_events(entry)
            for label, text in events:
                prefix = (label + ": ") if label else ""
                lines.append(stamp[11:19] + " " + prefix + cut(text, full))
    for key in ("session", "branch", "folder", "start", "end"):
        print(key + ": " + str(header.get(key, "unknown")))
    print()
    print("\n".join(lines))


if __name__ == "__main__":
    main()
