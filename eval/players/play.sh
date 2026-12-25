#!/bin/bash
# Two AI players with their own characters, on their own phones. They only know what's on the screen.
# play.sh <site> <name> <port> "<first player>" "<second player>"      needs the claude command, signed in
set -u; cd "$(dirname "$0")"; SITE=$1 N=$2 PORT=$3 ONE=$4 TWO=${5:-}; OUT="runs/$N"; mkdir -p "$OUT"; : > "$OUT/link.txt"
curl -s -m 2 "http://127.0.0.1:$PORT/" -d '{"who":"x","verb":"log","text":""}' >/dev/null && { echo "port $PORT is already in use, so nothing was played"; exit 3; }
node device.mjs serve "$PORT" > "$OUT/device.log" 2>&1 & DEV=$!; trap 'curl -s -m 5 -d "{\"who\":\"one\",\"verb\":\"quit\",\"text\":\"\"}" "http://127.0.0.1:$PORT/" >/dev/null; sleep 1; kill -9 $DEV 2>/dev/null' EXIT; sleep 3
RULES='You are playing a person, trying a website on your phone for the first time. Nobody has told you anything about it. Stay in character, and act on what you see, not on what you guess the site wants.
Drive your phone only with this command, one step at a time, from the current folder: node device.mjs '"$PORT"' PHONE VERB TEXT
Verbs: open URL | see | tap WORDS ON THE BUTTON | type FIELD NAME=what you type | wait SECONDS | clipboard (what you last copied) | picture (then Read the file it names, to look at the screen).
Every step prints what is on the screen. █ is a blacked-out word. Do not read any other files, look at code, or use the web. Take a picture at least twice: early on, and at the end.
Play one whole game to the end, then find your way to starting a second one, and stop there. If you are stuck for 90 seconds, stop and say so.
Your last message is only this JSON: {"finished": true/false, "got_it_after_seconds_or_steps": "...", "what_i_thought_it_was_at_first": "...", "confused_by": ["exact words or screen, and why"], "best_moment": "...", "worst_moment": "...", "nervous_when_raising": 0-10, "would_send_to_a_friend": 0-10, "why": "...", "bugs": ["exact steps"], "one_change": "..."}'
run() { env -u ANTHROPIC_API_KEY claude -p --model sonnet --allowedTools "Bash(node device.mjs:*)" "Bash(cat runs/$N/link.txt)" "Bash(sleep:*)" "Read(/$PWD/shots/**)" --strict-mcp-config --setting-sources "" --no-session-persistence "$1" < /dev/null > "$OUT/$2.json" 2> "$OUT/$2.err"; }
if [ -z "$TWO" ]; then run "$RULES
Your phone is called one. Start at $SITE
You: $ONE Nobody else is around, so you'll be playing whatever the site offers for that." one
else
run "$RULES
Your phone is called one. Start at $SITE
You: $ONE When the site gives you a link to send, copy it, run clipboard, and put just the web address in a file by running: node device.mjs $PORT one clipboard . Then say nothing else about it: your friend is watching for it and will open it. Keep waiting on that page, up to 3 minutes, then play." one &
( for i in $(seq 90); do L=$(curl -s -d '{"who":"one","verb":"clipboard","text":""}' "http://127.0.0.1:$PORT/" | grep -oE 'https?://[^ ]*/d/[A-Z]{8}' | head -1); [ -n "$L" ] && break; sleep 2; done; echo "$L" > "$OUT/link.txt"
[ -n "$L" ] && run "$RULES
Your phone is called two. Your friend has just sent you this link in a chat: $L . Open it.
You: $TWO" two ) & wait; fi
curl -s -d '{"who":"one","verb":"log","text":""}' "http://127.0.0.1:$PORT/" > "$OUT/steps.txt"; grep ERROR "$OUT/steps.txt"; for f in one two; do [ -s "$OUT/$f.json" ] && echo "== $N $f" && cat "$OUT/$f.json"; done
