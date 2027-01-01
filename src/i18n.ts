export type Lang = 'de' | 'en';
/** The language of the browser decides: German for de-*, English for everybody else. */
export const pickLang = (languages: readonly string[]): Lang => (/^de\b/i.test(languages[0] ?? '') ? 'de' : 'en');
export const lang: Lang = pickLang(typeof navigator === 'undefined' ? ['de'] : navigator.languages?.length ? navigator.languages : [navigator.language]);

/** For words that belong to one place only, such as posters */
export const say = (de: string, en: string): string => (lang === 'de' ? de : en);

const TEXTS = {
  title: ['GISW Open World', 'GISW Open World'],
  subtitle: ['Triff deine Freunde auf dem Campus, spielt und lernt zusammen.', 'Meet your friends on campus, play and learn together.'],
  nameLabel: ['Spitzname (freiwillig)', 'Nickname (optional)'],
  nameHint: ['Nimm nicht deinen echten Namen, alle können ihn sehen.', 'Do not use your real name, everyone can see it.'],
  newLook: ['Anderes Aussehen', 'Change look'],
  play: ['Statistik erlauben und spielen', 'Allow statistics and play'],
  consent: [
    'Mit dem Klick erlaubst du verschlüsselte Statistik für den Betreiber: Räume, Spiele, Punkte, Abenteuer-Quests, Spielzeit, Gerätetyp, Fehler. Kein Name, Chat, Bild oder Ton, außer du schickst selbst Feedback. {0} Unter 16? Frag deine Eltern.',
    'By clicking you allow encrypted statistics for the operator: rooms, games, points, adventure quests, playing time, type of device, errors. No name, chat, picture or sound, unless you send feedback yourself. {0} Under 16? Ask your parents.',
  ],
  talkNear: ['Kommst du anderen nahe, startet ein Videochat.', 'When you get close to others, a video chat starts.'],
  talkAsk: ['Ein Videochat startet erst, wenn beide auf „Videochat“ tippen.', 'A video chat only starts when both of you press “Video chat”.'],
  more: ['Was andere sehen können', 'What others can see'],
  moreText: [
    'Es gibt keinen Spielserver, die Browser sprechen direkt miteinander. Deshalb sehen Mitspieler technisch deine IP-Adresse, ebenso die Vermittler (öffentliche Nostr-Relays, STUN-Server von Google, TURN-Server von Metered). Lassen zwei Netze keine direkte Verbindung zu, leiten diese alles verschlüsselt weiter. Der Campus ist öffentlich, auch Fremde können kommen. Dort startet ein Videochat erst, wenn beide auf „Videochat“ tippen. In privaten Räumen startet er von selbst, sobald du nah bei anderen stehst: Sie sehen und hören dich dann über Kamera und Mikrofon. Gehst du weg, endet das. Du kannst beides ausschalten. Deine besten Ergebnisse erscheinen mit deinem Spitznamen in der öffentlichen Bestenliste. Quests aus dem Alltag, Fotos und dein Standort bleiben auf deinem Gerät. An Dingen mit ▶ gibt es Lernvideos von YouTube. Beim ersten Mal wirst du gefragt, erst danach lädt dein Browser etwas von dort, und es gelten die Regeln von Google. Mit „Feedback“ kannst du dem Betreiber etwas sagen oder schreiben, gesendet wird es erst, wenn du auf „Senden“ tippst. Unter „Einstellungen“ kannst du alles zurückziehen. ',
    'There is no game server, the browsers talk to each other directly. Other players can therefore technically see your IP address, and so can the go-betweens (public Nostr relays, STUN servers of Google, TURN servers of Metered). If two networks allow no direct connection, these pass everything on, encrypted. The campus is public, strangers can come too. There, a video chat only starts when both of you press “Video chat”. In private rooms it starts by itself as soon as you stand close to others: they then see and hear you through your camera and microphone. It ends when you walk away. You can turn both off. Your best results appear with your nickname on the public leaderboard. Everyday quests, photos and your location stay on your device. Things with ▶ have learning videos from YouTube. You are asked the first time; only then does your browser load anything from there, and the rules of Google apply. With “Feedback” you can say or write something to the operator, it is only sent when you press “Send”. You can withdraw everything under "Settings". ',
  ],
  unofficial: ['Freies Projekt, keine offizielle Seite der Schule. Karte: © OpenStreetMap-Mitwirkende', 'Independent project, not an official page of the school. Map: © OpenStreetMap contributors'],
  loading: ['Campus wird gebaut …', 'Building the campus …'],
  loadingZone: ['{0} wird geladen …', 'Loading {0} …'], loadFail: ['Der Raum lässt sich gerade nicht laden. Prüfe deine Verbindung.', 'The room cannot be loaded right now. Check your connection.'],
  user: ['Nutzer', 'User'],
  you: ['du', 'you'],
  zone_campus: ['Campus', 'Campus'], zone_kiga: ['Kindergarten', 'Kindergarten'], zone_grund: ['Grundschule', 'Elementary school'],
  zone_ober: ['Oberschule', 'Upper school'], zone_gym: ['Turnhalle', 'Gym'], zone_aula: ['Aula', 'Assembly hall'],
  enter: ['{0} betreten', 'Enter {0}'], leave: ['Nach draußen', 'Go outside'],
  playGame: ['{0} spielen', 'Play {0}'],
  online: ['{0} online', '{0} online'], connecting: ['Verbinde …', 'Connecting …'], alone: ['Noch niemand hier', 'Nobody here yet'],
  help: ['WASD oder Pfeile: laufen · Umschalt: rennen · Ziehen: umsehen · E: benutzen', 'WASD or arrows: walk · Shift: run · Drag: look around · E: use'],
  helpTouch: ['Links ziehen: laufen · rechts ziehen: umsehen', 'Drag left: walk · drag right: look around'],
  goTo: ['Wohin?', 'Go to'], boards: ['Bestenliste', 'Leaderboard'], settings: ['Einstellungen', 'Settings'], close: ['Schließen', 'Close'],
  // people
  wave: ['Winken', 'Wave'], call: ['Videochat', 'Video chat'], block: ['Blockieren', 'Block'],
  waves: ['{0} winkt dir zu', '{0} waves at you'], blocked: ['{0} ist blockiert', '{0} is blocked'],
  noVideo: ['Mit {0} geht gerade nur Textchat: Eure Netze lassen keine direkte Verbindung zu.', 'Only text chat works with {0} right now: your networks do not allow a direct connection.'],
  noMedia: ['Kamera und Mikrofon sind nicht verfügbar. Erlaube sie in den Einstellungen des Browsers.', 'Camera and microphone are not available. Allow them in the settings of your browser.'],
  busy: ['Nicht verfügbar: {0}. Schließe andere Programme oder Fenster, die gerade darauf zugreifen, und tippe dann hier auf {1}.', 'Not available: {0}. Close other programs or windows that are using it, then press {1} here.'],
  mic: ['Mikrofon', 'Microphone'], cam: ['Kamera', 'Camera'], hangup: ['Verlassen', 'Leave'], chat: ['Nachricht an die Gruppe', 'Message to the group'], send: ['Senden', 'Send'],
  // games
  sub_math: ['Mathematik', 'Maths'], sub_deutsch: ['Deutsch', 'German'], sub_english: ['Englisch', 'English'], sub_sport: ['Sport', 'Sports'],
  ex_squat: ['Kniebeugen', 'Squats'], ex_jack: ['Hampelmann', 'Jumping jacks'], ex_knee: ['Knieheben', 'High knees'], ex_arms: ['Arme hoch', 'Arm raises'],
  playVideo: ['Video abspielen', 'Play video'], stopVideo: ['Video anhalten', 'Stop video'], mistakes: ['Häufige Fehler:', 'Common mistakes:'],
  howQuiz: ['Eine Minute, so viele richtige Antworten wie möglich. Serien geben Extrapunkte.', 'One minute, as many right answers as you can. Streaks earn extra points.'],
  solo: ['Allein spielen', 'Play alone'], versus: ['Gegeneinander', 'Against each other'], coop: ['Gemeinsam', 'Together'],
  versusHint: ['Wer holt die meisten Punkte?', 'Who gets the most points?'], coopHint: ['Schafft zusammen das Ziel!', 'Reach the goal as a team!'],
  waitingRounds: ['Offene Runden', 'Open rounds'], join: ['Mitmachen', 'Join'], hosted: ['{0} wartet auf Mitspieler', '{0} is waiting for players'],
  lobby: ['Wer macht mit?', 'Who is in?'], lobbyWait: ['Andere sehen die Runde, wenn sie dieses Spiel öffnen.', 'Others see the round when they open this game.'],
  start: ['Los geht’s', 'Start'], waitHost: ['Warte, bis {0} startet', 'Wait for {0} to start'], back: ['Zurück', 'Back'], again: ['Noch einmal', 'Play again'],
  roundClosed: ['Die Runde wurde geschlossen', 'The round was closed'],
  points: ['{0} Punkte', '{0} points'], teamGoal: ['Teamziel: {0} von {1}', 'Team goal: {0} of {1}'],
  won: ['Gewonnen!', 'You won!'], draw: ['Unentschieden!', 'A draw!'], wonOther: ['{0} gewinnt', '{0} wins'], teamYes: ['Teamziel geschafft!', 'Team goal reached!'], teamNo: ['Knapp daneben, versucht es noch einmal', 'So close, try again'],
  done: ['Geschafft!', 'Well done!'], newBest: ['Neue persönliche Bestleistung', 'New personal best'], waitOthers: ['Die anderen spielen noch …', 'The others are still playing …'],
  boardMonth: ['Bestenliste des Monats', 'Leaderboard of the month'], boardEmpty: ['Noch niemand. Sei die erste Person!', 'Nobody yet. Be the first!'], boardLoading: ['Wird geladen …', 'Loading …'], boardOffline: ['Gerade nicht erreichbar', 'Cannot be reached right now'], boardOff: ['Nur auf der veröffentlichten Seite verfügbar', 'Only available on the published site'],
  howMany: ['Wie viele sind es?', 'How many are there?'], together: ['Wie viele zusammen?', 'How many altogether?'], solve: ['Rechne aus', 'Solve'],
  findPicture: ['Welches Bild passt?', 'Which picture fits?'], article: ['Welcher Artikel passt?', 'Which article fits?'], spellDe: ['Schreibe das Wort auf Deutsch', 'Spell the word in German'], spellEn: ['Schreibe das Wort auf Englisch', 'Spell the word in English'],
  translateEn: ['Wie heißt das auf Englisch?', 'What is this in English?'], fill: ['Was passt?', 'What fits?'], listen: ['Noch einmal hören', 'Listen again'],
  camStart: ['Kamera starten', 'Start camera'], camLoading: ['Bewegungserkennung wird geladen …', 'Loading motion tracking …'],
  camPrivacy: ['Das Bild wird nur auf deinem Gerät ausgewertet und nicht gesendet. Schaff dir etwas Platz.', 'The picture is only analysed on your device and never sent. Make some room around you.'],
  camFail: ['Die Kamera lässt sich nicht starten. Prüfe, ob der Browser sie benutzen darf.', 'The camera could not be started. Check that the browser may use it.'],
  camNoBody: ['Geh zurück, bis dein ganzer Körper im Bild ist', 'Step back until your whole body is in the picture'], camReady: ['Du bist gut zu sehen', 'We can see you well'],
  // feedback
  fbAsk: ['Was ist kaputt, was fehlt, was ist toll? Sprich oder schreib.', 'What is broken, what is missing, what is great? Speak or write.'],
  fbWhat: ['Aufnahme, Text, dein Ort im Spiel und dein Gerätetyp gehen verschlüsselt an den Betreiber. Er verbessert damit das Spiel, auch mit Hilfe einer KI, und löscht sie nach 100 Tagen. Nenne bitte keine Namen oder Adressen.', 'Recording, text, your place in the game and your type of device go to the operator, encrypted. They are used to improve the game, also with the help of an AI, and deleted after 100 days. Please do not mention names or addresses.'],
  fbRecord: ['Aufnehmen', 'Record'], fbStop: ['Stopp', 'Stop'], fbDelete: ['Löschen', 'Delete'], fbLimit: ['Höchstens {0} Sekunden', 'Up to {0} seconds'], fbWrite: ['Oder schreib es auf', 'Or write it down'],
  fbSpeech: ['Was du sagst, erscheint unten auch als Text. Dein Gerät macht das selbst.', 'What you say also appears below as text. Your device does that by itself.'],
  fbLoad: ['Sprache auch in Text verwandeln (lädt einmal etwa 200 MB)', 'Also turn speech into text (loads about 200 MB once)'], fbLoading: ['Sprachpaket wird geladen …', 'Loading the language pack …'], fbNoSpeech: ['Das Sprachpaket lässt sich nicht laden. Die Aufnahme geht trotzdem.', 'The language pack cannot be loaded. You can still record.'],
  fbWords: ['Das Mikrofon ist aus. Der Text wird noch fertig …', 'The microphone is off. The text is being completed …'], fbMoment: ['Einen Moment …', 'One moment …'],
  fbNoMic: ['Das Mikrofon ist nicht verfügbar. Du kannst auch schreiben.', 'The microphone is not available. You can also write.'],
  fbSending: ['Wird gesendet …', 'Sending …'], fbThanks: ['Danke! Dein Feedback ist angekommen.', 'Thank you! Your feedback has arrived.'], fbLater: ['Danke! Dein Feedback wird gesendet, sobald das Netz es zulässt.', 'Thank you! Your feedback will be sent as soon as the network allows.'],
  fbFail: ['Das hat nicht geklappt. Versuch es bitte noch einmal.', 'That did not work. Please try again.'], fbBack: ['Weiterspielen', 'Keep playing'],
  // settings
  sound: ['Ton', 'Sound'], videos: ['Lernvideos (YouTube)', 'Learning videos (YouTube)'], dnd: ['Nicht stören: Videochat startet nicht von selbst', 'Do not disturb: video chat does not start by itself'],
  privateRoom: ['Eigener Raum für deine Klasse', 'Private room for your class'], privateText: ['Nur wer den Link hat, kommt hinein. Alle anderen bleiben auf dem öffentlichen Campus.', 'Only people with the link can enter. Everyone else stays on the public campus.'],
  createRoom: ['Eigenen Raum öffnen', 'Open a private room'], copyLink: ['Link kopieren', 'Copy link'], copied: ['Link kopiert', 'Link copied'], publicRoom: ['Zurück zum öffentlichen Campus', 'Back to the public campus'],
  withdraw: ['Zustimmung zurückziehen und Daten löschen', 'Withdraw consent and delete data'], withdrawText: ['Löscht Schlüssel, Quests und Einstellungen in diesem Browser, nimmt deine Ergebnisse aus der Bestenliste und beendet das Spiel.', 'Deletes the keys, quests and settings in this browser, takes your results off the leaderboard and ends the game.'],
  noWebgl: ['Dein Browser kann keine 3D-Grafik anzeigen.', 'Your browser cannot show 3D graphics.'],
  signWelcome: ['WILLKOMMEN', 'WELCOME'],
} satisfies Record<string, [string, string]>;

export type Key = keyof typeof TEXTS;
export function t(key: Key, ...values: (string | number)[]): string {
  return TEXTS[key][lang === 'de' ? 0 : 1].replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)] ?? ''));
}
