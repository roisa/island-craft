#!/usr/bin/env python3
"""A temporary voiceover for the six promo videos (promo/vo.tsv), with Google's Indonesian voices, so the draft
videos can be cut before the real voices (the parent, and the child) are recorded. Not used by the game.
  python3 promo/vo.py            -> promo/vo/<video>-<line>.mp3
  python3 promo/vo.py --force    -> remake them
Runs in Google Cloud Shell like tools/voice/gen.py (whose credentials and API call it uses)."""
import csv, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "tools", "voice"))
import gen  # noqa: E402
VOICES = {"parent": "id-ID-Chirp3-HD-Aoede", "kid": "id-ID-Chirp3-HD-Leda"}
OUT = os.path.join(HERE, "vo")
os.makedirs(OUT, exist_ok=True)
force = "--force" in sys.argv
rows = list(csv.DictReader(open(os.path.join(HERE, "vo.tsv"), encoding="utf-8"), delimiter="\t"))
made = 0
for r in rows:
    f = os.path.join(OUT, f"{r['video']}-{r['line']}.mp3")
    if os.path.exists(f) and not force: continue
    audio = gen.synth(r["text"], VOICES[r["who"]])
    open(f, "wb").write(audio); made += 1
    print(f"  {r['video']}-{r['line']} ({r['who']}): {r['text']}", flush=True)
print(f"✅ made {made} of {len(rows)} lines in {OUT}")
