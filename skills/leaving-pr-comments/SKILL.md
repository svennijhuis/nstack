---
name: leaving-pr-comments
description: Use whenever you write, post, reply to, or resolve a review comment on a pull request, on GitHub or Azure DevOps. Drafts easy, plain, technical comments first, runs a writing check on each one, and posts only when the user asks.
---

# Leaving PR comments

Write comments a tired engineer understands on the first read. Draft first. Post only when the user asks.

The writing rules come from the external skills `technical-writing`, `unslop` and `deslop` listed in `setup-nstack-skills`.

## Rules that outrank the rest

- **Draft by default.** Show the drafted comments to the user. Do not post, reply, resolve, vote, approve or request changes until the user asks for that action. A request to review is not a request to post.
- **One concern per comment.** Two problems are two comments.
- **No secrets.** Before you post, read each comment, quote and attachment for tokens, keys, internal URLs and private details.
- **Resolve only after the reply is posted.** Never resolve or close a thread before your reply or your fix is on the PR.

## When not to use this skill

- Posting, replying, resolving, voting or approving when the user did not ask for it. Draft and stop.
- A full code review of a change. This skill only words and places comments. Use `code-audit` to find the problems.
- A PR description, a commit message or a code comment. Those are not review comments.
- Chat or questions about a PR with no comment to leave on it.
- Hosts other than GitHub and Azure DevOps. Ask the user.

## Which host

Read the URL of the `origin` remote. A `github.com` URL means GitHub. A `dev.azure.com`, `visualstudio.com` or `ssh.dev.azure.com` URL means Azure DevOps. Anything else: ask the user.

## Write the comment

Each comment has these parts, in this order, in plain words:

1. **Severity** as the first word: `blocking:`, `suggestion:`, `nit:` or `question:`.
2. **The problem**, with the symbol, file, value or command name from the code. Lead with the conclusion.
3. **Why it matters.** Say what breaks, for whom, and when.
4. **How you know.** One short clause: you ran it, or you read the line. Leave it out of a `nit:`.
5. **The fix.** Say what to change. On GitHub, use a suggestion block when the fix replaces whole lines. Azure DevOps has no suggestion blocks, so describe the change or put it in a normal code block.

### Bugs and edge cases

A comment that flags a bug or an edge case names the scenario and the consequence. Write it as: "Edge case: if X happens, then Y goes wrong." Give X as a concrete input, state or sequence of events. Give Y as what the user or the system sees. Then say how you know and give the fix.

A bad comment says only that something "might break with empty input". A good one names the input (an empty `items` list), what fails (the first-item lookup throws), what the user sees (a blank checkout page), which line it read, and the guard that fixes it.

### Unsure: ask, do not claim

Say "this is a bug" or "this is wrong" only when you verified it in the code or by running it. When you are not sure, write a `question:` comment. Say what you checked, what you could not tell, and what would go wrong if your guess is right: "Question: is X intended? If Y, this could cause Z." Do not word a guess as a fact.

`blocking:` and `suggestion:` state something you verified. `nit:` is a preference and needs no proof. `question:` is not verified.

A bad comment claims a cache "will leak memory". A good one asks whether the cache is meant to live for the whole process, says no eviction was found in that file but the caller was not checked, and names the risk: memory grows with every new user.

### Rules for the words

- Use short, everyday words. "Use", not "utilize". Cut every word that does no work.
- No praise filler, canned thanks, narration of your steps, hedging stacks, or hype. The one clause on how you know is evidence, not narration.
- Say "you" to the author and talk about the code, not the person.
- A question is a real question you cannot answer from the code.
- Leave the comment out when you have nothing concrete to say.

## Writing check before every comment

Run this on each comment, every time, before you show it as final or post it:

1. Call `technical-writing` on the text. Fix long words, passive voice, and sentences that carry two thoughts.
2. Call `unslop` on the text. Remove AI tells: filler openers, "not just X but Y", forced groups of three, fancy words for "is", bold labels everywhere, decorative emoji.
3. When the comment holds code or a suggestion block, call `deslop` on that code.
4. Search the prose for em dashes (U+2014), en dashes (U+2013) and a hyphen with a space on each side used as a dash. Replace each with a period or a comma. Leave list markers and code alone.
5. Read it once as the author would. If any sentence can be read two ways, rewrite it.

A skill that is not installed: say so once, name `/setup-nstack-skills`, and apply the rules above by hand.

## Attribution

When you post for the user, start the comment with one line that says an agent wrote it for them: "Agent comment for <user>, written by <model>." Use the model name the harness reports. Do not guess one. On GitHub, put that line in a note callout. Azure DevOps does not render callouts, so write it as plain text. Skip the line only when the user asks to post a text exactly as written. Do not add it to PR descriptions or commit messages.

## GitHub

Find the owner, repository and PR number first. The current branch's PR is the default. Use the `gh` CLI or the GitHub MCP tools.

- **Top-level comment:** a plain comment on the PR. Pass the body from a file, so quotes and newlines survive.
- **Inline comments as one review.** Post all drafted comments in one review through the pull request reviews endpoint, so the author gets one notification. Each comment names the file path and the line in the new file. For a range, also give the start line. Pin the review to the PR's head commit.
- **Review verdict.** Post the review as a plain comment unless the user asks for an approval or for changes. Leave the verdict out to keep the review pending.
- **Lines outside the diff.** GitHub rejects a comment on a line the diff does not show. Comment on the nearest changed line and name the real line in the text.
- **Suggestion block.** A fenced block marked `suggestion` inside the comment body. It replaces the commented line or range, so it must hold the whole new text of those lines.
- **Review summary** is the body of the review: the verdict in one line, then how many blocking comments, suggestions and nits.
- **Reply** to a thread through the replies endpoint of the comment you answer.
- **Resolve** a thread after the reply is posted. Find the thread id through the GraphQL review threads of the PR, then call the resolve review thread mutation.

After posting, show the user the URL GitHub returns for each comment or review.

## Azure DevOps

Use `az repos pr` for what it covers: showing the PR and voting. Threads on files have no `az repos pr` command, so call the pull request threads REST API (version 7.1) through `az devops invoke`. That needs the `azure-devops` extension and `az login`. Find the organization, project, repository and PR number first, and set the organization and project as defaults.

- **Thread on a file range.** The thread context names the file path, starting with `/`, and the start and end of the range. Lines and columns start at 1. Use the right-file positions for lines in the new file and the left-file positions for lines in the old file. For a whole line, start at column 1 and end one past the last column.
- **Top-level comment:** a thread with no file context.
- **Reply:** add a comment to the thread through the thread comments resource, with the parent set to the id of the comment you answer.
- **Comment status** is the thread status: active, pending, fixed, won't fix, closed or by design. Create every new thread as active. Set fixed or closed only after the reply is posted, by updating the thread.
- **Vote** only when the user asks for a verdict. The votes are approve, approve with suggestions, wait for author, reject and reset.
- **Summary:** post one top-level thread with the verdict in one line and the counts of blocking comments, suggestions and nits.
- Show the user the id of each thread you posted.

## Before you finish

- Every comment passed the writing check.
- No em dashes or en dashes in any comment.
- Nothing was posted that the user did not ask to post.
