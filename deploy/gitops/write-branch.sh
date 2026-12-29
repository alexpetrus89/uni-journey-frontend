#!/usr/bin/env bash
# Adds a commit to the branch that Flux follows: the folder deploy/ of the current commit, and images.yaml.
#   GH_TOKEN=... deploy/gitops/write-branch.sh <branch> <images.yaml>      only from a workflow (staging.yml)
# The same file is in both repositories.
#
# No checkout of the branch and no merge: the commit is put together from its parts, so nothing of the old one can
# be left behind. It is added on top, never in place of the others: that history says what ran and when.
set -euo pipefail
branch=${1:?branch}
images=${2:?images.yaml}
remote="${GITHUB_SERVER_URL:?}/${GITHUB_REPOSITORY:?}"
# the token goes in the environment: on a command line every process of the machine could read it
auth=$(printf 'x-access-token:%s' "${GH_TOKEN:?}" | base64 -w0)
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="http.$GITHUB_SERVER_URL/.extraheader" GIT_CONFIG_VALUE_0="Authorization: Basic $auth"
export GIT_AUTHOR_NAME="github-actions[bot]" GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL

tree=$(printf '100644 blob %s\timages.yaml\n040000 tree %s\tdeploy\n' \
    "$(git hash-object -w "$images")" "$(git rev-parse HEAD:deploy)" | git mktree)
message="$branch: $(git log -1 --format='%h %s')"

parent=()
if git ls-remote --exit-code --heads "$remote" "$branch" > /dev/null; then
    git fetch --quiet --depth 1 "$remote" "refs/heads/$branch"
    parent=(-p "$(git rev-parse FETCH_HEAD)")
fi
commit=$(git commit-tree "$tree" "${parent[@]}" -m "$message")
# refused if somebody wrote in the meantime: never forced
git push --quiet "$remote" "$commit:refs/heads/$branch"
echo "$branch is at $commit: $message"
