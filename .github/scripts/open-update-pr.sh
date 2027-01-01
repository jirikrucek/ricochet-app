#!/usr/bin/env bash
# Opens the pull request for an automated update. The update itself runs in
# an earlier, read-only job, which runs third-party code (npm, the skills
# CLI, OpenSpec) and hands over its changes as a patch. This script runs in
# a fresh job with write access and runs none of that code, so nothing it
# left behind (a hook, a PATH entry, a process) can reach the token. The
# update-skills job also hands over what its skill scan found.
#
# Environment:
#   GH_TOKEN     token with contents and pull-requests write
#   BASE_BRANCH  branch the pull request targets
#   BRANCH       branch to create, chore/update-<what>-<date or version>
#   PATCH        the update job's patch (git diff --cached --binary)
#   ALLOWED_PATHS
#                space-separated files and folders (ending in /) the patch
#                may change; any other path fails the run
#   TITLE        commit message and pull request title
#   BODY         pull request body
#   FINDINGS     optional: what failed the update job's skill scan, one finding
#                per line (npm run skills:scan -- --findings). A file with a
#                finding makes the pull request a draft that lists them
#   RUN_URL      with FINDINGS: the workflow run, whose log has the report

set -euo pipefail

# The update job ran third-party code, so its branch name, findings and
# patch are as untrusted as that code: check each before it is used.
if ! [[ "$BRANCH" =~ ^chore/update-[a-z]+-[0-9a-z.]+$ ]]; then
  echo "::error::Unexpected branch name from the update job"
  exit 1
fi

# The unit test also runs this on macOS, whose bash is 3.2: it has no mapfile,
# with set -u it fails on "${array[@]}" when the array is empty, and it goes on
# after a loop whose input file is missing.
draft=()
if [ -n "${FINDINGS:-}" ]; then
  if ! [ -f "$FINDINGS" ]; then
    echo "::error::The update job handed over no findings file"
    exit 1
  fi
  findings=()
  while IFS= read -r finding || [ -n "$finding" ]; do
    if ! [[ "$finding" =~ ^(HIGH|CRITICAL)\ [A-Za-z0-9_]{1,100}\ \.agents/skills/[A-Za-z0-9_./!?:-]{1,200}$ ]]; then
      echo "::error::Unexpected finding from the update job"
      exit 1
    fi
    findings+=("$finding")
  done < "$FINDINGS"
  guide="https://github.com/$GITHUB_REPOSITORY/blob/$BASE_BRANCH/docs/guides/dependencies-guide.md#skill-scanner"
  if [ "${#findings[@]}" -gt 0 ]; then
    draft=(--draft)
    BODY="**The security scan failed with ${#findings[@]} finding(s), so this is a draft.** Read the diff before you run an agent on this branch: the flagged text may be an instruction to it. Then follow [what to do when the scan fails]($guide).

\`\`\`text
$(printf '%s\n' "${findings[@]:0:50}")
\`\`\`

At most 50 findings are listed. [The run's log]($RUN_URL) has all of them, with the text each is about.

$BODY"
  else
    BODY="$BODY

The [security scan]($guide) found nothing \`HIGH\` or \`CRITICAL\`. It finds known patterns only, so a pass doesn't prove that a skill is safe. [The run's log]($RUN_URL) has any lower finding."
  fi
fi

auth=$(printf 'x-access-token:%s' "$GH_TOKEN" | base64 | tr -d '\n')
# GitHub masks the token in logs, but not its base64 form.
echo "::add-mask::$auth"
git_auth=(-c "http.https://github.com/.extraheader=AUTHORIZATION: basic $auth")

# A branch from an earlier run belongs to its pull request, which may have
# commits added since: leave both as they are. A branch without one is left
# by a run that failed after its push; it may hold an older update, so a
# human decides, and the run fails until then.
if git "${git_auth[@]}" ls-remote --exit-code --heads origin "$BRANCH" > /dev/null; then
  prs=$(gh pr list --head "$BRANCH" --state all --json number --jq length)
  if [ "$prs" -gt 0 ]; then
    echo "::notice::$BRANCH already exists with its pull request, so both are left as they are."
    exit 0
  fi
  echo "::error::$BRANCH exists without a pull request. Open one for it, or delete the branch so the next run recreates it."
  exit 1
elif [ $? -ne 2 ]; then
  echo "::error::Could not check whether $BRANCH exists on origin"
  exit 1
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git checkout -b "$BRANCH"
git apply --index "$PATCH"
read -r -a allowed <<< "$ALLOWED_PATHS"
outside=()
# --no-renames lists both sides of a rename, so a file can't be moved out
# of a path outside the list; -z keeps unusual names unquoted.
while IFS= read -r -d '' path; do
  ok=false
  for entry in "${allowed[@]}"; do
    if [ "$path" = "$entry" ] || { [[ "$entry" == */ ]] && [[ "$path" == "$entry"* ]]; }; then
      ok=true
      break
    fi
  done
  $ok || outside+=("$path")
done < <(git diff --cached --name-only --no-renames -z)
if [ "${#outside[@]}" -gt 0 ]; then
  echo "::error::The update changes paths outside ${ALLOWED_PATHS}: ${outside[*]}"
  exit 1
fi
git commit -m "$TITLE"
# Without --force: if the branch appeared since the check, fail.
git "${git_auth[@]}" push origin "$BRANCH"
url=$(gh pr create --base "$BASE_BRANCH" --head "$BRANCH" --title "$TITLE" --body "$BODY" ${draft[@]+"${draft[@]}"})
echo "$url"
# GitHub asks no code owner to review a draft, so assign it: that notifies.
if [ "${#draft[@]}" -gt 0 ]; then
  echo "::warning title=Security scan failed::$url is a draft that lists the findings."
  gh api "repos/$GITHUB_REPOSITORY/issues/${url##*/}/assignees" --silent \
    -f "assignees[]=$GITHUB_REPOSITORY_OWNER" ||
    echo "::warning::Could not assign $url to $GITHUB_REPOSITORY_OWNER"
fi
