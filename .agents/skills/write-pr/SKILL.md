---
name: write-pr
description: "Write a PR body, in place of /pr: run /pr, and list what the PR changes in the meaning of the project's rule text. Use when writing or rewriting a PR body."
---

Write the body with `/pr`, then tell the reviewer what its text diff hides: each rule that the PR's rewording changed in **meaning**.

## Steps

### 1. Write the body

Run `/pr`, and add what the project's agent instructions ask of a PR body.

Done when every section of its template is filled.

### 2. Check for reworded rule text

The **rule text** is the files that the project's agent instructions name as such; when they name none, skip to step 4. Resolve the PR's base branch, as `origin/<branch>`, to the **base** with `/pin-fixed-point`, and run `git diff --no-renames --numstat <base> HEAD -- <rule text>`, which prints the added and the removed lines per file, a renamed file under both its paths.

The **reworded files** are the ones with a removed line. With none, skip to step 4: a file that only gained lines hides nothing in its text diff.

### 3. Compare the meaning

Dispatch one sub-agent, so that the agent that made the edit doesn't judge its own work, on the model and thinking level the project's agent instructions give the `standard` tier in this harness, and on the session's own when they give none. Its prompt is these lines, filled in, and nothing about what the change is for:

```text
Read `<path of this skill's folder>/compare-meaning.md` and follow it.

- Base commit: `<base>`
- Head commit: `<HEAD's SHA>`
- Paths: <every path that step 2's command printed>

Work from these two commits alone: read files with `git show <commit>:<path>`, and look at no issue, pull request or commit message. Your whole reply is the report that file describes.
```

Put the report in the body as a section `## Changes in meaning`, right after **Summary**: the line `Compared <base>..<head>` with the two SHAs, then the report word for word. When you check an item against the diff and find it wrong, keep it and add `Author: <why>` to it, so the reviewer decides.

Done when the section holds both SHAs and the sub-agent's list, or `None` in place of the list.

### 4. Hand over the body

Done when the body has the section exactly when step 2 found a reworded file, and, for a body with the section, `git diff <the section's head> HEAD -- <rule text>` prints nothing. When it prints a change or fails, the section is stale: run this skill again.
