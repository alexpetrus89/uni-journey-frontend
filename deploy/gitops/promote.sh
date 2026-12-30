#!/usr/bin/env bash
# Prepares the passage from staging to production: a branch "promotion" that holds what staging ran, to be merged into
# "production" with a pull request. Prints the address that opens it.
#   GH_TOKEN=... deploy/gitops/promote.sh [commit of the branch staging]      only from a workflow (promote.yml)
# Without a commit: the last one. The same file is in both repositories.
#
# Nothing is built: production gets the same charts and the same images, by digest. The commit is put together as in
# write-branch.sh, on top of what production has now, so it never conflicts, not even after a way back.
set -euo pipefail
remote="${GITHUB_SERVER_URL:?}/${GITHUB_REPOSITORY:?}"
auth=$(printf 'x-access-token:%s' "${GH_TOKEN:?}" | base64 -w0)
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="http.$GITHUB_SERVER_URL/.extraheader" GIT_CONFIG_VALUE_0="Authorization: Basic $auth"
export GIT_AUTHOR_NAME="github-actions[bot]" GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL

git fetch --quiet "$remote" "+refs/heads/staging:refs/promote/staging"
version=$(git rev-parse --verify --quiet --end-of-options "${1:-refs/promote/staging}^{commit}") || { echo "No such commit: $1"; exit 1; }
git merge-base --is-ancestor "$version" refs/promote/staging || { echo "$version never was in staging"; exit 1; }

if ! git ls-remote --exit-code --heads "$remote" production > /dev/null; then
    # the first time a pull request needs something to be merged into
    empty=$(git commit-tree "$(git mktree < /dev/null)" -m "production: nothing yet")
    git push --quiet "$remote" "$empty:refs/heads/production"
fi
git fetch --quiet "$remote" "+refs/heads/production:refs/promote/production"
if [ "$(git rev-parse "$version^{tree}")" = "$(git rev-parse "refs/promote/production^{tree}")" ]; then
    echo "Production already has this version: nothing to promote."
    exit 0
fi

subject=$(git log -1 --format=%s "$version")
title="production: ${subject#staging: }"
commit=$(git commit-tree "$version^{tree}" -p refs/promote/production -m "$title" -m "From staging, commit $version")
# "promotion" is only a proposal, the last one counts: this is the one branch that is overwritten
git push --quiet --force "$remote" "$commit:refs/heads/promotion"
address="$remote/compare/production...promotion?quick_pull=1&title=$(jq -rn --arg title "$title" '$title | @uri')"
echo "Ready: $title"
echo "$address"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    printf '%s\n\n**[Open the pull request](%s)** and merge it: production has it within two minutes.\n' "$title" "$address" >> "$GITHUB_STEP_SUMMARY"
fi
