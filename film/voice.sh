#!/bin/sh
# Speaks film/script.json with Piper. film/voice.sh <folder> — voices: Thorsten (CC0), Ryan (CC BY-NC-SA 4.0)
set -e
cd "$(dirname "$0")"; mkdir -p "$1"; V=~/.local/share/piper
for lang in de en; do
  [ $lang = de ] && voice=$V/de_DE-thorsten-medium.onnx || voice=$V/en_US-ryan-high.onnx
  node -e 'for (const s of require("./script.json")) console.log(s.id + "\t" + s[process.argv[1]])' $lang | while IFS="$(printf '\t')" read -r id text; do
    [ -s "$1/$lang-$id.wav" ] || echo "$text" | piper --model "$voice" --length_scale 0.95 --sentence_silence 0.25 --output_file "$1/$lang-$id.wav" 2>/dev/null
  done
done
