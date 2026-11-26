#!/usr/bin/env bash
# Puts the blog & CMS API online at https://wink.tomrhodes.it
#
# Run it from a checkout of the repo, on a computer with Node:
#
#     deploy/deploy.sh you@your-vps [ssh-port]
#
# It builds the API here, copies it up, and then runs deploy/on-the-server.sh
# there with sudo (it asks for your password). Run it again whenever the API
# changes: the first time it also installs MongoDB and sets up the services,
# nginx and the certificate; after that it just updates.
set -euo pipefail

server="${1:?Say where: deploy/deploy.sh you@your-vps [ssh-port]}"
# With no port given, ssh uses your SSH config (so `deploy/deploy.sh tjrhodes` just works).
ssh_options=()
[ -n "${2:-}" ] && ssh_options=(-p "$2")
repo="$(cd "$(dirname "$0")/.." && pwd)"
upload="wink-blog-upload"

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

say "Checking the tools needed here"
for tool in node npm rsync ssh; do
	command -v "$tool" >/dev/null || { echo "Needs $tool, which isn't installed here."; exit 1; }
done

# The server installs exactly what package-lock.json lists, so it must be the
# committed one: a lock file rewritten by a different npm version (newer npm
# drops some optional packages) makes the server refuse to install.
say "Checking the package files match what's committed"
if ! git -C "$repo" diff --quiet -- package.json package-lock.json; then
	echo "package.json or package-lock.json has changes that aren't committed."
	echo "Commit them, or set them aside with: git stash push -- package.json package-lock.json"
	exit 1
fi

say "Building the API"
(cd "$repo" && npm ci && npm run build)

say "Copying everything up to $server"
copy() { rsync -az --delete -e "ssh ${ssh_options[*]}" "$@"; }
ssh "${ssh_options[@]}" "$server" "mkdir -p $upload"
copy "$repo/dist" "$repo/public" "$repo/deploy" "$repo/package.json" "$repo/package-lock.json" "$server:$upload/"

say "Setting it up there (sudo will ask for your password)"
ssh -t "${ssh_options[@]}" "$server" "sudo bash $upload/deploy/on-the-server.sh \"\$HOME/$upload\""
