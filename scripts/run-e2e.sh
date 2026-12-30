#!/bin/sh
# Starts the built app in demo mode with empty data, runs the browser check, and stops it.
PLT_DEMO=1 CRON_SECRET=test-cron node node_modules/next/dist/bin/next start -p 3100 > /tmp/infronex-e2e.log 2>&1 & S=$!
sleep 4; python3 -u scripts/e2e.py; R=$?; kill $S; exit $R
