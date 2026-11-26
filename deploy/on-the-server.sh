#!/usr/bin/env bash
# Runs on the VPS, as root (deploy/deploy.sh starts it): makes sure Node and
# MongoDB are there, moves the upload into /opt/wink-blog, installs the API's
# packages, and (the first time) sets up the services, the nightly reset, the
# nginx site and the HTTPS certificate. Safe to run again and again.
set -euo pipefail

upload="${1:?Where the upload is}"
home=/opt/wink-blog
domain=wink.tomrhodes.it
site=/etc/nginx/sites-available/$domain

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

check_node() {
	say "Checking Node (the API needs 22 or newer)"
	local major
	major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
	if [ "$major" -lt 22 ]; then
		echo "Node here is version $major. Install Node 22, for example:"
		echo "  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash - && sudo apt install -y nodejs"
		exit 1
	fi
}

# MongoDB 8.0 from MongoDB's own package repository. It listens only on
# 127.0.0.1 by default, so nothing outside the VPS can reach it.
install_mongodb() {
	say "Installing MongoDB 8.0"
	local ubuntu
	ubuntu="$(. /etc/os-release && echo "$VERSION_CODENAME")"
	case "$ubuntu" in noble|jammy|focal) ;; *) echo "MongoDB 8.0 supports Ubuntu 24.04, 22.04 and 20.04; this is '$ubuntu'."; exit 1 ;; esac
	grep -qw avx /proc/cpuinfo || { echo "This CPU lacks AVX, which MongoDB 5 and newer need."; exit 1; }
	apt-get install -y gnupg curl
	curl -fsSL https://pgp.mongodb.com/server-8.0.asc | gpg --yes -o /usr/share/keyrings/mongodb-server-8.0.gpg --dearmor
	echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu $ubuntu/mongodb-org/8.0 multiverse" > /etc/apt/sources.list.d/mongodb-org-8.0.list
	apt-get update
	apt-get install -y mongodb-org
}

start_mongodb() {
	command -v mongod >/dev/null || install_mongodb
	say "Starting MongoDB"
	systemctl enable --now mongod
	for _ in $(seq 30); do (exec 3<>/dev/tcp/127.0.0.1/27017) 2>/dev/null && return; sleep 1; done
	echo "MongoDB didn't start. See: journalctl -u mongod -n 50"
	exit 1
}

move_in() {
	say "Moving the new version into $home"
	id wink-blog >/dev/null 2>&1 || useradd --system --home "$home" --shell /usr/sbin/nologin wink-blog
	mkdir -p "$home"
	rsync -a --delete --exclude node_modules --exclude .has-sample-posts "$upload/" "$home/"
	chown -R wink-blog:wink-blog "$home"
	(cd "$home" && sudo -u wink-blog npm ci --omit=dev --no-audit --no-fund)
}

start_services() {
	say "The API service and the nightly reset of the sample posts"
	install -m 644 "$home/deploy/wink-blog.service" "$home/deploy/wink-blog-reset.service" "$home/deploy/wink-blog-reset.timer" /etc/systemd/system/
	systemctl daemon-reload
	systemctl enable wink-blog >/dev/null
	systemctl restart wink-blog
	systemctl enable --now wink-blog-reset.timer >/dev/null
}

# The first time only: put the sample posts in, so the demo isn't empty.
first_sample_posts() {
	[ -f "$home/.has-sample-posts" ] && return
	say "Putting in the sample posts"
	systemctl start wink-blog-reset
	touch "$home/.has-sample-posts"
}

set_up_nginx() {
	say "The nginx site for $domain"
	if [ -f "$site" ]; then echo "Already set up; left as it is."; return; fi
	install -m 644 "$home/deploy/nginx-wink.conf" "$site"
	ln -sf "$site" "/etc/nginx/sites-enabled/$domain"
	nginx -t && systemctl reload nginx
	echo "Getting a certificate (the DNS record for $domain must point here first)."
	if command -v certbot >/dev/null; then certbot --nginx -d "$domain"; else echo "certbot isn't installed: sudo apt install certbot python3-certbot-nginx, then: sudo certbot --nginx -d $domain"; fi
}

check_it_answers() {
	say "Checking it answers"
	sleep 2
	if curl -fsS http://127.0.0.1:3150/health >/dev/null; then echo "The API is running: https://$domain"; else echo "It didn't answer. See: journalctl -u wink-blog -n 50"; exit 1; fi
}

check_node
start_mongodb
move_in
start_services
first_sample_posts
set_up_nginx
check_it_answers
