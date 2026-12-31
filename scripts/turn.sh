#!/bin/bash
# Stores the login of the TURN server as the secret TURN of this repository and publishes the game again.
# In the dashboard of Metered: Credentials, "Get credential", reveal the password, "Copy snippet". Then run this script. It never shows the password.
set -euo pipefail
cd "$(dirname "$0")/.."
text=$(wl-paste --no-newline 2>/dev/null || xclip -selection clipboard -o 2>/dev/null || xsel -b 2>/dev/null || true)
user=$(grep -oP 'username"?\s*[:=]\s*"?\K[A-Za-z0-9_-]+' -i <<<"$text" | head -1 || true)
password=$(grep -oP '(credential|password)"?\s*[:=]\s*"?\K[^"\s,<>:]+' -i <<<"$text" | head -1 || true)
if [[ ${#user} -lt 8 || ${#password} -lt 8 ]]; then echo 'No login found in the clipboard. Reveal the password in the dashboard first, then press "Copy snippet".' >&2; exit 1; fi
printf '%s:%s' "$user" "$password" | gh secret set TURN
echo "Stored for user ${user:0:4}…"
gh workflow run pages.yml
