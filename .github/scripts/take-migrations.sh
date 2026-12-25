#!/usr/bin/env bash
# Replaces the checkout's supabase/migrations/ with the one of a pull
# request's commit, for the preview-migrations workflow. The rest of the
# checkout, the scripts included, stays main's, so the job that holds the
# database's connection string runs none of the pull request's code.
#
# Only regular files with a migration's name are taken: the Supabase CLI
# would follow a symlink out of the folder, to a file that holds a secret.
#
# Environment:
#   HEAD_SHA  the pull request's commit, present in the checkout

set -euo pipefail

if ! [[ "$HEAD_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "::error::Unexpected commit SHA"
  exit 1
fi

folder=supabase/migrations
rm -rf "$folder"
mkdir -p "$folder"

git ls-tree "$HEAD_SHA" "$folder/" | while read -r mode _type object path; do
  name=${path##*/}
  if ! [[ "$mode" == 100644 && "$name" =~ ^[0-9]{14}_[A-Za-z0-9_]+\.sql$ ]]; then
    echo "::error::$folder holds something other than regular files named <14-digit timestamp>_<name>.sql"
    exit 1
  fi
  git cat-file blob "$object" > "$folder/$name"
done
