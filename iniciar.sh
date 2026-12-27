#!/bin/sh
set -eu
cd "$(dirname "$0")"
node -e "if(Number(process.versions.node.split('.')[0])<24) process.exit(1)" || { echo 'Instale Node.js 24'; exit 1; }
test -f node_modules/.package-lock.json || npm ci --omit=dev
echo 'Abra http://127.0.0.1:3000 no navegador'
exec node server.mjs
