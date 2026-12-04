---
name: backlog-item
description: Record a bug or an improvement in the backlog by creating a GitHub issue with gh (title, body and one label) and adding its line to the README Backlog. Use when the user asks to note down, record or add something to the backlog, or to open an issue.
---

# Backlog item

GitHub issues are the source of truth of the backlog. The `## Backlog` section of the README only has one line per open issue, with its number linked. The full description lives in the issue, never in the README.

## Before you start
- Call `gh` by name, never by its full path. The permission rules of `.claude/settings.json` match on how the command starts, so with a full path `gh issue create` would not be forced to ask. If `gh` is not found, or `gh auth status` fails, stop and tell the user.
- Check `git status`, because step 6 edits the README. On `main` with pending changes, tell the user before going on.
- The repository is public, and so is everything in an issue: no secrets, tokens or personal data. Put every word that starts with `@` in backticks (`@types/node`), or GitHub notifies that user.

## 1. Understand
- Is it a bug (something behaves wrongly) or an improvement? One issue per problem.
- Check in the code what you are going to claim (files, functions, behavior), and say what you could not verify. Do not fix it: this skill only records it.
- Ask if something important is missing, such as the steps to reproduce or the expected behavior.

## 2. Look for duplicates
Run `gh issue list --state all --search "<keywords>"`, and `gh issue view <N>` for the likely matches. If an issue already covers it, tell the user and stop.

## 3. Pick one label
Check the existing ones with `gh label list`. Use the first of these that fits:

| Label | When |
|---|---|
| `security` | Authentication, authorization or data protection |
| `accessibility` | A barrier for people with disabilities, even if it is also a bug |
| `bug` | Something behaves wrongly |
| `tech-debt` | Types, tests, tooling or refactors, with no change for the user |
| `documentation` | Only documentation |
| `enhancement` | New or better behavior |

If none fits, propose a new label (name, color and description) and create it with `gh label create` only after the user approves it.

## 4. Show the draft and wait for approval
Write the issue in English. Show the user, in the chat:
- **Title**: short, with no final period. It is also the text of the README line.
- **Label**
- **Body**, complete, exactly as it will be sent, with these sections (leave out the empty ones): `## Problem`, `## Proposal`, `## To decide`, `## Notes` (files, tests, related issues as `#N`).
- **README line**

Then stop and wait for explicit approval. If the user changes anything, show the draft again. The permission prompt of `gh issue create` is not that approval: it does not show the body.

## 5. Create the issue
1. Write the body to a file in the scratchpad directory with the Write tool, not inside the repository.
2. Run `gh issue create --title "<title>" --label <label> --body-file "<path to the file>"`.
3. The output is the URL of the issue. Its last segment is the number `N`.

If the command fails, check `gh issue list --state all --limit 10` before retrying, so the issue is not created twice.

## 6. Add the line to the README
- If you are on `main` and it is clean, create a branch first: `git switch -c docs/<short-description>`. On `main` with pending changes, do not edit: give the user the line. On any other branch, add it there and say so.
- With the Edit tool, add this line at the end of the list in `## Backlog`:

  ```markdown
  - [ ] <title> ([#N](https://github.com/antonio06/time-tracker/issues/N))
  ```

- `N` comes from the output of `gh issue create`. Never guess it.
- Do not commit.

Finally, tell the user the URL of the issue, its label, the line added and the branch it is in.

## Closing an issue
It is not part of this skill. The pull request that resolves it carries `Closes #N` and removes its line from the README (see "Ramas" in `CLAUDE.md`).
