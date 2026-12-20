---
name: leaving-pr-comments
description: Use whenever you write, post, reply to, or resolve a review comment on a pull request, on GitHub or Azure DevOps. Drafts easy, plain, technical comments first, runs a writing check on each one, and posts only when the user asks.
---

# Leaving PR comments

Write comments a tired engineer understands on the first read. Draft first. Post only when the user asks.

Adapted from [t3dotgg/tstack](https://github.com/t3dotgg/tstack/blob/main/skills/leaving-pr-comments/SKILL.md) (MIT). The writing rules come from the external skills `technical-writing`, `unslop` and `deslop` listed in `setup-nstack-skills`.

## Rules that outrank the rest

- **Draft by default.** Show the drafted comments to the user. Do not post, reply, resolve, vote, approve or request changes until the user asks for that action. A request to review is not a request to post.
- **One concern per comment.** Two problems are two comments.
- **No secrets.** Before you post, read each comment, quote and attachment for tokens, keys, internal URLs and private details.
- **Resolve only after the reply is posted.** Never resolve or close a thread you did not reply to or fix.

## When not to use this skill

- Posting, replying, resolving, voting or approving when the user did not ask for it. Draft and stop.
- A full code review of a change. This skill only words and places comments. Use `code-audit` to find the problems.
- A PR description, a commit message or a code comment. Those are not review comments.
- Chat or questions about a PR with no comment to leave on it.
- Hosts other than GitHub and Azure DevOps. Ask the user.

## Which host

Run `git remote get-url origin`. A `github.com` URL means GitHub. A `dev.azure.com`, `visualstudio.com` or `ssh.dev.azure.com` URL means Azure DevOps. Anything else: ask the user.

## Write the comment

Each comment has these parts, in this order, in plain words:

1. **Severity** as the first word: `blocking:`, `suggestion:`, `nit:` or `question:`.
2. **The problem**, with the symbol, file, value or command name from the code. Lead with the conclusion.
3. **Why it matters.** Say what breaks, for whom, and when. Mark what you verified (you ran it, you read the line) apart from what you judge.
4. **The fix.** Show the change. On GitHub, use a suggestion block when the fix replaces whole lines. Azure DevOps has no suggestion blocks: show the fix in a normal code block.

Example:

~~~md
blocking: `parseDate` returns `null` for an empty string, and `renderRow` calls `.getTime()` on it. The page crashes for rows with no date (I ran it with `date: ""`).

Return `undefined` and skip the cell:

```suggestion
return value === "" ? undefined : new Date(value);
```
~~~

### Bugs and edge cases

A comment that flags a bug or an edge case names the scenario and the consequence. Write it as: "Edge case: if X happens, then Y goes wrong." Give X as a concrete input, state or sequence of events. Give Y as what the user or the system sees. Add one line on how you know (you ran it, or you read the line). Then give the fix.

Bad:

~~~md
This might break with empty input.
~~~

Good:

~~~md
blocking: edge case. If `items` is empty, `items[0].id` throws a `TypeError` and the checkout page shows a blank screen. I read `cart.ts:18` and there is no length check. Guard it:

```suggestion
const firstId = items[0]?.id;
```
~~~

### Unsure: ask, do not claim

Say "this is a bug" or "this is wrong" only when you verified it in the code or by running it. When you are not sure, write a `question:` comment. Say what you checked, what you could not tell, and what would go wrong if your guess is right: "Question: is X intended? If Y, this could cause Z." Do not word a guess as a fact. Mark confidence in the first word: `blocking:`, `suggestion:` and `nit:` are verified. `question:` is not verified.

Bad:

~~~md
blocking: this cache never expires and will leak memory.
~~~

Good:

~~~md
question: is `cache` meant to live for the whole process? I found no eviction in `cache.ts`, but I did not check the caller. If it holds one entry per user, memory grows with every new user.
~~~

### Rules for the words


- Use short, everyday words. "Use", not "utilize". Cut every word that does no work.
- No praise filler, canned thanks, status narration ("I looked at..."), hedging stacks, or hype.
- Say "you" to the author and talk about the code, not the person.
- A question is a real question you cannot answer from the code.
- Leave the comment out when you have nothing concrete to say.

## Writing check before every comment

Run this on each comment, every time, before you show it as final or post it:

1. Call `technical-writing` on the text. Fix long words, passive voice, and sentences that carry two thoughts.
2. Call `unslop` on the text. Remove AI tells: filler openers, "not just X but Y", forced groups of three, fancy words for "is", bold labels everywhere, decorative emoji.
3. When the comment holds code or a suggestion block, call `deslop` on that code.
4. Search the text for the characters U+2014 and U+2013 and for " - " used as a dash. Replace each with a period or a comma.
5. Read it once as the author would. If any sentence can be read two ways, rewrite it.

A skill that is not installed: say so once, name `/setup-nstack-skills`, and apply the rules above by hand.

## Attribution

When you post for the user, start the comment with one line that says an agent wrote it for them: `Agent comment for <user>, written by <model>.` Use the model name the harness reports. Do not guess one. On GitHub, wrap that line in a `> [!NOTE]` callout. Azure DevOps does not render callouts, so write it as plain text. Skip the line only when the user asks to post a text exactly as written. Do not add it to PR descriptions or commit messages.

## GitHub

Set `OWNER`, `REPO` and `PR` first (`gh pr view --json number,url` shows the current branch's PR). Use the `gh` CLI or the GitHub MCP tools.

**Top-level comment**

```sh
gh pr comment "$PR" --body-file comment.md
```

**Inline comments as one review.** Collect all drafted comments into one review, so the author gets one notification. `line` is the line number in the new file when `side` is `RIGHT`. For a range add `start_line` and `start_side`.

```sh
HEAD=$(gh pr view "$PR" --json headRefOid --jq .headRefOid)
jq -n --arg sha "$HEAD" --rawfile body review.md --rawfile c1 comment1.md '{
  commit_id: $sha,
  event: "COMMENT",
  body: $body,
  comments: [
    {path: "src/date.ts", line: 42, side: "RIGHT", body: $c1}
  ]
}' | gh api -X POST "repos/$OWNER/$REPO/pulls/$PR/reviews" --input -
```

- `event` is `COMMENT`, `APPROVE` or `REQUEST_CHANGES`. Use `COMMENT` unless the user asks for a verdict. Leave `event` out to keep the review pending.
- A line that is not in the diff makes the call fail with 422. Comment on the nearest changed line and name the real line in the text.
- **Suggestion block**, inside the comment body, replaces the commented line or range:

  ~~~md
  nit: name says what it holds.

  ```suggestion
  const retryCount = 3;
  ```
  ~~~

- **Review summary** is the `body` of the review: the verdict in one line, then how many blocking comments, suggestions and nits.
- **Reply** to a thread: `gh api -X POST repos/$OWNER/$REPO/pulls/$PR/comments/$COMMENT_ID/replies -f body="..."`.
- **Resolve** a thread after the reply is posted. Find the thread id, then resolve it:

```sh
gh api graphql -f query='query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){pullRequest(number:$n){reviewThreads(first:100){nodes{id isResolved comments(first:1){nodes{databaseId path}}}}}}}' -f o="$OWNER" -f r="$REPO" -F n="$PR"
gh api graphql -f query='mutation($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}' -f id="$THREAD_ID"
```

After posting, check that GitHub returned a comment or review URL (`html_url`) and show it to the user.

## Azure DevOps

Use `az repos pr` for what it covers. Threads on files have no `az repos pr` command, so call the REST API through `az devops invoke` (needs the `azure-devops` extension and `az login`). Set `ORG`, `PROJECT`, `REPO` and `PR` first. `REPO` is the repository name or id.

```sh
az devops configure --defaults organization="https://dev.azure.com/$ORG" project="$PROJECT"
az repos pr show --id "$PR"
```

**Thread on a file range.** `filePath` starts with `/`. Lines and offsets start at 1. Use `rightFileStart` and `rightFileEnd` for lines in the new file and `leftFileStart` and `leftFileEnd` for lines in the old file. `offset` is the column. For a whole line, start at offset 1 and end at the last column plus 1.

```sh
jq -n --rawfile c comment1.md '{
  comments: [{parentCommentId: 0, content: $c, commentType: 1}],
  status: "active",
  threadContext: {
    filePath: "/src/date.ts",
    rightFileStart: {line: 42, offset: 1},
    rightFileEnd:   {line: 42, offset: 60}
  }
}' > thread.json

az devops invoke --area git --resource pullRequestThreads \
  --route-parameters project="$PROJECT" repositoryId="$REPO" pullRequestId="$PR" \
  --http-method POST --in-file thread.json --api-version 7.1
```

- **Top-level comment:** the same call without `threadContext`.
- **Reply:** resource `pullRequestThreadComments`, add `threadId=<id>` to the route parameters, and send `{"content": "...", "parentCommentId": 1, "commentType": 1}` (the id of the comment you reply to).
- **Comment status** is the thread `status`: `active`, `pending`, `fixed`, `wontFix`, `closed` or `byDesign`. Create every new thread as `active`. Set `fixed` or `closed` only after the reply is posted. Change it with `--http-method PATCH` on resource `pullRequestThreads` with `threadId` in the route parameters and `{"status": "fixed"}` in the file.
- **Vote** only when the user asks for a verdict:

```sh
az repos pr set-vote --id "$PR" --vote wait-for-author
```

  Values: `approve`, `approve-with-suggestions`, `wait-for-author`, `reject`, `reset`.
- **Summary:** post one top-level thread with the verdict in one line and the counts of blocking comments, suggestions and nits.
- Show each posted thread id to the user. Each response holds the `id` of the new thread.

## Before you finish

- Every comment passed the writing check.
- No em dashes or en dashes in any comment.
- Nothing was posted that the user did not ask to post.
