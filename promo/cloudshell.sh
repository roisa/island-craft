#!/usr/bin/env bash
# The six promo videos' temporary voiceover, in Google Cloud Shell, pushed to a new branch for Claude.
#   bash promo/cloudshell.sh
set -euo pipefail
cd "$(dirname "$0")/.."
gcloud services enable texttospeech.googleapis.com >/dev/null
python3 promo/vo.py
BR="promo-vo-$(date +%Y%m%d-%H%M)"; git checkout -q -b "$BR"
git add promo/vo/*.mp3
git -c user.name="${GIT_NAME:-babymo}" -c user.email="${GIT_EMAIL:-babymo@users.noreply.github.com}" commit -q -m "Promo videos: temporary voiceover"
git push -q -u origin "$BR"
echo ""
echo "✅ Done — pushed branch: $BR"
echo "   Tell Claude: \"promo voice $BR\""
