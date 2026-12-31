#!/bin/bash
# Stores the login of the TURN server as the secret TURN of this repository and publishes the game again. It never shows the password.
# In the dashboard of Metered under Credentials, copy one of these, then run this script:
#   the snippet with "username" and "credential" (reveal the password first)      scripts/turn.sh
#   the address https://<app>.metered.live/api/v1/turn/credentials?apiKey=…       scripts/turn.sh
#   only the API key, the name of the app is in the address of the dashboard      scripts/turn.sh <app>
set -euo pipefail
cd "$(dirname "$0")/.."
app=${1:-}; app=${app#https://}; app=${app%%.metered.live*}
text=$(wl-paste --no-newline 2>/dev/null || xclip -selection clipboard -o 2>/dev/null || xsel -b 2>/dev/null || true)
fail() { echo "$1" >&2; exit 1; }

key=$(grep -oP 'apiKey=\K[A-Za-z0-9_-]{20,}' <<<"$text" | head -1 || true)
if [[ -n $key ]]; then app=$(grep -oP 'https://\K[a-z0-9-]+(?=\.metered\.live)' -i <<<"$text" | head -1 || true)
elif [[ $text =~ ^[[:space:]]*([0-9A-Za-z_-]{30,64})[[:space:]]*$ ]]; then
  key=${BASH_REMATCH[1]}
  [[ -n $app ]] || fail 'The clipboard holds an API key. Add the name of the app: scripts/turn.sh <app>, as in https://<app>.metered.live'
fi
if [[ -n $key ]]; then
  [[ $app =~ ^[A-Za-z0-9-]+$ ]] || fail 'The name of the app may only have letters, digits and hyphens.'
  # The key goes to curl on its standard input, so that it does not show up in the list of processes.
  text=$(curl -sS -m 20 --fail --config - <<<"url = \"https://$app.metered.live/api/v1/turn/credentials?apiKey=$key\"") || fail "$app.metered.live did not accept the API key."
fi

user=$(grep -oP 'username"?\s*[:=]\s*"?\K[A-Za-z0-9_-]+' -i <<<"$text" | head -1 || true)
password=$(grep -oP '(credential|password)"?\s*[:=]\s*"?\K[^"\s,<>:]+' -i <<<"$text" | head -1 || true)
[[ ${#user} -ge 8 && ${#password} -ge 8 ]] || fail "No login found: the clipboard has ${#text} characters, but no \"username\" and \"credential\". Reveal the password in the dashboard first, then press \"Copy snippet\"."
printf '%s:%s' "$user" "$password" | gh secret set TURN
echo "Stored for user ${user:0:4}…"
gh workflow run pages.yml
