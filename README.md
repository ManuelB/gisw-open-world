# GISW Open World

**Play: https://manuelb.github.io/gisw-open-world/**

A multiplayer 3D browser game on the campus of the German International School Washington D.C. Walk around, meet friends, talk by video and play learning games together. German or English, depending on the language of the browser. This is an independent project, not an official page of the school.

| Place | Games |
| --- | --- |
| Kindergarten, elementary school, upper school | Maths, German and English, each at the level of the room |
| Gym | Squats, jumping jacks, high knees, arm raises. The webcam counts, a voice counts along |
| Assembly hall | Meeting place for a class |
| Campus | Golden feathers to find, friendship circle |

Every game can be played alone, against each other or together towards a team goal, and has a leaderboard that starts anew every month.

## Quests

The quest book holds 25 quests. The story about the griffin opens chapter by chapter with points from the mini games and feathers hidden in every place; some quests need two or three players. Others happen in real life: brushing teeth for a week, reading ten times ten minutes, five activities on Seesaw, timing the school bus, picking up litter, visiting a library. [What research says about this](docs/FORSCHUNG.md) (German).

- **Bound to the player.** Every browser creates a key that cannot be read out. All entries are signed with it and chained, so quests copied from somebody else are worth nothing. Tasks for several players need the signed confirmation of the others. This also means that quests cannot be moved to another device.
- **Private.** Everyday quests, photos, places and bus times never leave the device. Of a litter photo only a fingerprint of 64 bits is kept.
- **No prizes.** The game runs without a server, so a skilled person can cheat for themselves. Points and quests must never decide about marks or prizes.

## Feedback

“🎙️ Feedback” records up to 90 seconds of speech, takes a text, or both. It goes encrypted to the operator, who reads it in the [Crypto Manager](https://github.com/ManuelB/crypto-manager) and can copy it as Markdown for a coding agent, including the command that takes a picture of the place (`e2e/shots.mjs`).

- **What goes along:** room, position and camera, frames per second, version (commit), browser with major version, system, size of the window, touch or not, language, time. No name, and nothing about others.
- **Speech to text only on the device.** Chrome 139 and newer can do it after loading a language pack of about 200 MB, which the player starts. Other recognition sends the voice to a company, so it is never used. Everywhere else the recording is sent without a text.
- **The microphone is only open while recording.** A video chat goes on, but its sound is off in both directions meanwhile.
- **Without a network** feedback waits in the browser for up to a week. Withdrawing the consent deletes it.

## How it works

- **No server.** Public [Nostr](https://nostr.com) relays introduce the browsers to each other ([Trystero](https://github.com/dmotz/trystero)), after that they talk directly through WebRTC. From nine players on, messages hop from player to player instead of everyone being connected to everyone.
- **Campus.** Buildings, paths, fields and trees come from [OpenStreetMap](https://www.openstreetmap.org/#map=18/39.010535/-77.176949). `scripts/osm.mjs` turns an extract into `src/world/osm.json`. The hills come from the elevation data of the U.S. Geological Survey (public domain). Facades, stairs and playgrounds follow photos.
- **Characters.** Children and the griffin are sculpted by our own scripts in `src/avatar/sculpt`, the griffin after the plush costume of the school's mascot. Walking and running use recorded movements by Quaternius. One number holds the whole appearance.
- **Rooms.** Modelled after photos on the school's website, including the [pictures of the opening in 1975](https://giswashington.org/historical-photos-documents.html). They give an impression and are not true to scale. The photos themselves are not part of the game or this repository.
- **Motion tracking.** [MediaPipe](https://ai.google.dev/edge/mediapipe) runs in the browser. The picture is not sent anywhere.
- **Statistics and leaderboards.** [Crypto Manager](https://github.com/ManuelB/crypto-manager). Only on manuelb.github.io, so that copies of this repository send nothing to its owner.

## Privacy and safety

- The game only starts after consent to the statistics. They are encrypted for the operator and contain no names, chats, pictures or sound. Only feedback carries what a player says or writes, and only after a press on “Send”. The operator’s copy is deleted after 100 days, and the relays are asked to delete theirs as well. "Settings" has a button to withdraw consent.
- The leaderboards are public: nickname or "Player" plus five characters, score and time are stored on public Nostr relays. Nobody should use their real name.
- The public campus is open to everyone on the internet. For a class, open a private room under "Settings" and share the link.
- In private rooms the video chat starts by itself when players stand close to each other, for up to six people, and ends when they walk away. On the public campus, where strangers can come along, both have to press “Video chat” first (`PUBLIC_TALK` in `src/main.ts`). Only the browser asks for the camera, once. Nobody's picture is sent before both browsers have seen each other close by, and everyone who listens has a tile, also without a camera. Alone, the camera is off. Microphone and camera can be turned off, the chat can be left, players can be blocked, and "Do not disturb" stops chats from starting by themselves.
- WebRTC shows the IP address to the other players. The relays and the STUN servers of Google and Cloudflare see it as well.
- There is no TURN server. Behind a strict firewall, as many schools have, players may not find each other.

## Development

Node.js 22 or newer.

```sh
npm install
npm run dev
npm test
npm run test:e2e     # several players in Google Chrome, with a local relay
npm run build        # static files in dist/

# the film that explains the game: voices, stand-ins for the webcams, recording, cut
film/voice.sh <folder>; node film/webcams.mjs <url> <folder>; node film/record.mjs <folder> de; python3 film/cut.py <folder> de
```

Every push to `main` is tested and published on GitHub Pages. Relays are listed in `relays.mjs`; the Content Security Policy allows no others.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Font Andika by SIL, OFL. Models, materials and light come mostly from [Poly Haven](https://polyhaven.com) (CC0), movements from the [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) by Quaternius (CC0), heights from the [U.S. Geological Survey](https://www.usgs.gov/3d-elevation-program), all authors are in `credits.txt` next to the game and in `public/assets/*/credits.json`; `scripts/assets.mjs` fetches and compresses them. The voices in the film are Thorsten (CC0) and Ryan (CC BY-NC-SA 4.0), spoken by [Piper](https://github.com/OHF-Voice/piper1-gpl). The licences of all libraries are in `licenses.txt` next to the game. `tests/fixtures/jumping-jacks.json` contains body landmarks from two videos on Wikimedia Commons (CC BY 3.0), named in the file.
