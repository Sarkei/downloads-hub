#!/bin/sh
set -e
apk add --no-cache git >/dev/null 2>&1
cd /repo
git add -A
git -c user.name="Tim Nagraszus" -c user.email="nagraszust@gmail.com" commit --no-verify -q -m "Downloads Hub 1.2.0: Helles Design als verbindlicher Startzustand, kein Aufblitzen beim Laden"
git log --oneline -1
git rev-parse --short HEAD
rm -f .git-commit.sh
