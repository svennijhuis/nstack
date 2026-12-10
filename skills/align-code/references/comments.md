# Comments

The comments standard is the `comment-root-cause` skill. Call it by name. Never restate its rules here.

## In a survey

- Judge every comment by its "Why is it there?" table. The source is `comment-root-cause`.
- `good`: a license or copyright header already in the file or required by the repo's license or policy, or a tool directive the tool requires and whose cause cannot be fixed here.
- `bad`: anything else, including a business rule, a why, a decision, a constraint, an outside fact, a doc comment, a comment that explains what the code does, a shortcut, a workaround, a `TODO`, and a false tool marker. Keep-worthy information belongs in an ADR, not in a comment. A tool marker you cannot confirm has Verdict `unjudged`, not `bad`.
- Count files per kind, not comments.

## In the report

Each `bad` kind is one standard. `Changes` lists the files. The fix is not done here: the person runs `/comment-root-cause <path>`. No line goes in the code standards file: `comment-root-cause` and the Docs section of `AGENTS.md` keep this standard.
