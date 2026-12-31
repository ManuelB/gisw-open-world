# GISW Open World

**Play: https://manuelb.github.io/gisw-open-world/**

A multiplayer 3D browser game on the campus of the German International School Washington D.C. Walk around, meet friends, talk by video and play learning games together. German or English, depending on the language of the browser. This is an independent project, not an official page of the school.

| Place | Games |
| --- | --- |
| Kindergarten, elementary school, upper school | Maths, German and English, each at the level of the room |
| Gym | Squats, jumping jacks, high knees, arm raises. The webcam counts, a voice counts along |

Every game can be played alone, against each other or together towards a team goal, and has a leaderboard that starts anew every month.

## How it works

- **No server.** Public [Nostr](https://nostr.com) relays introduce the browsers to each other ([Trystero](https://github.com/dmotz/trystero)), after that they talk directly through WebRTC. From nine players on, messages hop from player to player instead of everyone being connected to everyone.
- **Campus.** Buildings, paths, fields and trees come from [OpenStreetMap](https://www.openstreetmap.org/#map=18/39.010535/-77.176949). `scripts/osm.mjs` turns an extract into `src/world/osm.json`. The terrain is flat, because the map has no heights.
- **Rooms.** Modelled after photos on the school's website: the chalkboard wall and the month carpet of the preschool, the library corner with the red bench, the chemistry room, the stripes in the gym. They give an impression and are not true to scale. The photos themselves are not part of the game or this repository.
- **Motion tracking.** [MediaPipe](https://ai.google.dev/edge/mediapipe) runs in the browser. The picture is not sent anywhere.
- **Statistics and leaderboards.** [Crypto Manager](https://github.com/ManuelB/crypto-manager). Only on manuelb.github.io, so that copies of this repository send nothing to its owner.

## Privacy and safety

- The game only starts after consent to the statistics. They are encrypted for the operator and contain no names, chats, pictures or sound. "Settings" has a button to withdraw consent.
- The leaderboards are public: nickname or "Player" plus five characters, score and time are stored on public Nostr relays. Nobody should use their real name.
- The public campus is open to everyone on the internet. For a class, open a private room under "Settings" and share the link.
- A call needs both sides to agree and to be close to each other. Camera and microphone are off before that. Players can be blocked, calls can be turned off. Text can only be written within a call.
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
```

Every push to `main` is tested and published on GitHub Pages. Relays are listed in `relays.mjs`; the Content Security Policy allows no others.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Font Andika by SIL, OFL. The licences of all libraries are in `licenses.txt` next to the game. `tests/fixtures/jumping-jacks.json` contains body landmarks from two videos on Wikimedia Commons (CC BY 3.0), named in the file.
