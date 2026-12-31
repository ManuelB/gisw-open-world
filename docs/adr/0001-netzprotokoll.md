# ADR 0001: Wie die Spieler voneinander erfahren

Stand: 31.12.2026. Status: umgesetzt. ADR heißt „Architecture Decision Record“: Hier steht, was entschieden wurde und warum.

**Kurz gesagt:** Bisher bekam jeder alles, etwa siebenmal pro Sekunde. Jetzt bekommt jeder nur, was er braucht: Nahe Spieler hören oft voneinander, ferne selten, und wer geradeaus läuft, muss fast nichts sagen. Bei 14 laufenden Spielern sinkt der Upload pro Spieler von 1035 auf 24 kbit/s, und die Figuren stehen genauer an ihrem Platz als vorher. Trystero bleibt, ein Server kommt nicht dazu.

## Ausgangslage

Das Spiel liegt als statische Seite auf GitHub Pages. Es gibt keinen eigenen Server, keine Konten und kein Budget. Es spielen Kinder, also sollen möglichst wenige fremde Dienste etwas über sie erfahren. Die Browser finden sich über öffentliche Nostr-Relays und reden dann direkt miteinander (WebRTC, Bibliothek [Trystero](https://github.com/dmotz/trystero)).

Gemessen fielen drei Dinge auf:

1. **Kopien.** Ab zehn Spielern verbindet Trystero nicht mehr jeden mit jedem. Eine Nachricht an alle geben dann alle an ihre Nachbarn weiter. Jeder bekommt sie mehrfach, und jede Kopie trägt eine Signatur. Das ist der größte Posten.
2. **Verpackung.** Eine Position war rund 34 Byte Text. Mit allem, was Internet, Verschlüsselung und Trystero dazugeben, werden daraus etwa 165 Byte. Weniger Nachrichten bringen deshalb mehr als kleinere.
3. **Verspätung.** Die Figuren liefen dem letzten bekannten Ort hinterher. Beim Laufen waren sie meist rund 0,6 m zurück.

## Entscheidung

| Maßnahme | Was sie tut | Datei |
|---|---|---|
| Gezielt senden | Jede Position geht einzeln an die, die sie brauchen. Nichts wird mehr an alle verteilt. | `src/net.ts` |
| Nähe zählt | Bis 12 m höchstens 10-mal pro Sekunde, ab 0,12 m Abweichung. Bis 45 m höchstens 4-mal, ab 0,5 m. Weiter weg (Punkt auf der Karte) höchstens 1-mal, ab 2,5 m. In anderen Räumen zählt nur, dass jemand dort ist. | `src/interest.ts` |
| Vorausrechnen | Jede Nachricht enthält Ort und Geschwindigkeit. Der Empfänger lässt die Figur bis zu 1,5 s weiterlaufen. Der Sender rechnet dasselbe und meldet sich erst, wenn das Bild der anderen zu falsch wird. | `src/motion.ts` |
| Obergrenze | Höchstens 384 kbit/s für Positionen. Reicht das nicht, kommt zuerst, wessen Bild am falschesten ist. | `src/interest.ts` |
| Kleines Format | 9 bis 12 Byte statt rund 34. Der Ort ist auf 1,6 cm genau. | `src/wire.ts` |
| Kanal ohne Warten | Positionen laufen zwischen direkt verbundenen Spielern über einen zweiten Kanal. Was verloren geht, wird nicht wiederholt, sondern durch eine neuere Position ersetzt. | `src/lane.ts` |
| Weich korrigieren | Fehler springen nicht, sie klingen ab. Zu alte Nachrichten werden verworfen. | `src/motion.ts` |
| Grenze fürs Video | Höchstens 250 kbit/s je Gesprächspartner. | `src/net.ts` |

Alles, was ankommt, gilt weiter als nicht vertrauenswürdig. Falsche Länge, Version, Zone oder Bewegung: Die Nachricht wird verworfen. Die Grenze von 60 Nachrichten pro Sekunde und Spieler bleibt.

**Alte und neue Version.** Jeder Browser nennt im Profil das Format, das er lesen kann (`wire`). Wer die Seite noch nicht neu geladen hat, bekommt weiter das alte Format. Das ist mit zwei Browsern geprüft.

## Wirkung

**Gemessen** in Chrome mit lokalem Relay, alle auf einem Rechner (`e2e/netload.mjs`), je Wert ein Lauf von 20 s. kbit/s ohne die 28 Byte für IP und UDP je Paket.

| Szene | Wert | vorher | nachher |
|---|---|---|---|
| 2 Spieler laufen | Upload je Spieler | 7,9 kbit/s | 2,4 kbit/s |
| | Fehler der Figur, Mitte / 95 % / größter | 0,59 / 1,42 / 1,75 m | 0,08 / 0,49 / 1,36 m |
| 2 Spieler laufen, mit Paketverlust¹ | Fehler der Figur, Mitte / 95 % / größter | 0,58 / 1,85 / 4,08 m | 0,10 / 0,82 / 2,85 m |
| 8 Spieler laufen | Upload je Spieler | 51 kbit/s | 7 kbit/s |
| | Nachrichten je Spieler | 49/s | 9/s |
| 14 Spieler laufen | Upload je Spieler | 1035 kbit/s | 24 kbit/s |
| | Nachrichten je Spieler | 419/s | 17/s |
| Videochat zu zweit, unruhiges Bild | Upload je Spieler | 672 kbit/s | 309 kbit/s |

¹ Eingestellt waren 5 % beim Senden und 5 % beim Empfangen. Beim Ton gingen 7 bis 12 % verloren. Die Werte schwanken: In einem anderen Lauf lag die alte Version bei 0,60 / 2,56 / 4,13 m, die neue bei 0,15 / 0,79 / 1,88 m.

**Simuliert** mit den echten Modulen des Spiels und der Netzstruktur von Trystero (`scripts/netload.mjs`), je 20 s, ohne Paketverlust. kbit/s mit IP und UDP. Fehler in Metern: Mitte / 95 %.

| Szene | Spieler | Upload vorher | nachher | Fehler unter 6,5 m vorher | nachher | Fehler über 45 m vorher | nachher |
|---|---|---|---|---|---|---|---|
| stehen | 8 | 3,5 | 2,3 | 0,00 / 0,00 | 0,02 / 0,02 | – | – |
| laufen | 2 | 5,5 | 1,2 | 0,00 / 0,80 | 0,01 / 0,22 | – | – |
| laufen | 8 | 47 | 9 | 0,73 / 1,73 | 0,15 / 0,38 | 0,73 / 1,74 | 0,22 / 2,52 |
| laufen | 20 | 1357 | 102 | 0,87 / 2,33 | 0,17 / 0,67 | 0,87 / 2,47 | 0,38 / 2,61 |
| laufen | 50 | 1765 | 265 | 1,40 / 3,85 | 0,32 / 1,11 | 1,44 / 3,85 | 0,75 / 5,56 |
| über Campus und Räume verteilt | 50 | 1274 | 96 | 0,00 / 3,32 | 0,01 / 0,71 | 1,09 / 3,62 | 0,61 / 2,80 |
| alle in einem Raum | 50 | 1774 | 286 | 1,44 / 3,80 | 0,37 / 1,90 | 0,68 / 3,93 | 0,52 / 5,36 |

Bei 50 Spielern sendet der am stärksten belastete Browser noch rund 560 kbit/s, weil er für andere weiterleitet (vorher rund 1900).

**Berechnet** für den TURN-Server (20 GB im Monat, zwei Spieler, jedes Byte einmal gezählt). Wie der Anbieter wirklich zählt, ist nicht geprüft. Zählt er Eingang und Ausgang, halbieren sich die Stunden.

| Über TURN | vorher | nachher |
|---|---|---|
| nur laufen | 6,8 MB je Stunde | 2,2 MB je Stunde |
| Videochat, unruhiges Bild | 605 MB je Stunde, 33 Stunden im Monat | 278 MB je Stunde, 72 Stunden im Monat |

Den Vorrat verbraucht also das Video, nicht das Spiel. Beim [Umweg über die Relays](../../src/detour.ts) spart das kleine Format wenig: Ein Paket mit sechs Schritten schrumpft von 765 auf 701 Byte, denn Signatur und Verpackung bleiben. Mehr bringt, dass meist weniger Schritte nötig sind (zwei Schritte: 565 Byte).

## Was sich dabei als falsch herausstellte

- **Weniger Nachrichten allein war bei Paketverlust schlechter als vorher:** 3,49 statt 2,56 m Fehler bei 95 %. Der normale Kanal hält alles auf, bis das Verlorene wiederholt ist, und solange läuft die Figur falsch weiter. Erst der zweite Kanal hat das behoben. Weil dort auch ein „Ich stehe“ verloren gehen kann, folgt auf jede Änderung kurz darauf eine zweite Nachricht.
- **150 ms verzögert abspielen** ist in Spielen üblich, war hier aber ungenauer (0,70 / 1,65 m bei 8 Spielern). Vorausrechnen passt besser, weil Kinder meist einige Sekunden in eine Richtung laufen.
- **Kürzere Pausen bei scharfen Kurven** brachten nichts.

## Alternativen

| System | Warum nicht |
|---|---|
| Trystero unverändert | Ab zehn Spielern über 1 Mbit/s Upload. Für Handys zu viel. |
| [PeerJS](https://peerjs.com/server/cloud) | Der gemeinsame Vermittlungsserver ist kostenlos, für viel Verkehr soll man einen eigenen betreiben. Ein einzelner Dienst statt mehrerer Relays, und kein Gewinn bei den Positionen. |
| [simple-peer](https://github.com/feross/simple-peer) | Vermittelt nicht, das müsste man selbst bauen. Verbindet jeden mit jedem. |
| [geckos.io](https://github.com/geckosio/geckos.io) | Nachrichten ohne Warten sind dort Standard. Braucht aber einen eigenen Node.js-Server mit offenen Ports. |
| [Colyseus](https://docs.colyseus.io/deployment), [Nakama](https://heroiclabs.com/docs/nakama/getting-started/install/) | Fertige Spielserver mit vielem, was hier selbst gebaut ist. Man muss sie betreiben und bezahlen. |
| [LiveKit](https://livekit.com/pricing) | Verteilt Video sparsamer als wir. Kostenlos sind 5.000 Minuten im Monat, mit Konto. Die Zugangsschlüssel muss [ein eigener Server](https://docs.livekit.io/home/get-started/authentication/) ausstellen. |
| [Cloudflare Realtime](https://developers.cloudflare.com/realtime/sfu/pricing/) | 1.000 GB im Monat frei. Das Geheimnis der App darf [nicht in den Browser](https://developers.cloudflare.com/realtime/sfu/get-started/), also wieder ein eigener Server. |

Bei jedem Server liefe außerdem alles, auch Bild und Ton der Kinder, über einen Anbieter. Wechseln lohnt sich erst, wenn regelmäßig viel mehr als 50 Kinder zugleich spielen oder große Videorunden gewünscht sind.

## Literatur

| Quelle | Aussage | Im Spiel |
|---|---|---|
| [Boulanger, Kienzle, Verbrugge 2006](https://www.sable.mcgill.ca/~clump/papers/boulanger-06-comparing.pdf) | Alles an alle zu senden ist für große Spiele kein gangbarer Weg. Wände zu beachten spart gerade in Gebäuden viel. | Nähe und Räume bestimmen, wer was bekommt. |
| [Frohnmayer, Gift: TRIBES](https://www.gamedevs.org/uploads/tribes-networking-model.pdf) | Bei Zuständen zählt nur der neueste. Vorrang nach Entfernung, feste Bandbreite. | Obergrenze, Reihenfolge, nichts Veraltetes |
| [Colyseus, NSDI 2006](https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/bharambe/bharambe.pdf), Einleitung | Spiele vertragen kleine Unterschiede zwischen den Spielern. Meist geht es um Dinge in der Nähe. | Jeder Browser rechnet selbst. |
| [Donnybrook, SIGCOMM 2008](https://www.microsoft.com/en-us/research/publication/donnybrook-enabling-large-scale-high-speed-peer-to-peer-games/), Zusammenfassung | Man achtet nur auf wenige andere. Der Rest darf seltener kommen. | drei Stufen nach Entfernung |
| [Claypool, Claypool 2006](https://ftp.cs.wpi.edu/pub/techreports/pdf/06-13.pdf) | Verträgliche Verzögerung: rund 500 ms bei Spielen mit Blick von hinten auf die Figur, 100 ms aus den Augen der Figur | Unser Spiel gehört zur ersten Gruppe. |
| Glenn Fiedler: [Interpolation](https://gafferongames.com/post/snapshot_interpolation/), [Kompression](https://gafferongames.com/post/snapshot_compression/), [Zustände](https://gafferongames.com/post/state_synchronization/) | Nummerieren und Altes verwerfen, Zahlen runden, beide Seiten mit gerundeten Werten rechnen, Fehler weich ausgleichen | `src/wire.ts`, `src/motion.ts` |
| [Quake 3, Analyse von F. Sanglard](https://fabiensanglard.net/quake3/network.php) | Verlorenes wird nicht wiederholt, der nächste Stand ersetzt es. | `src/lane.ts` |
| [RFC 8831](https://www.rfc-editor.org/rfc/rfc8831.txt) | Nennt Positionen in Echtzeitspielen als Beispiel für unzuverlässige Kanäle. Wichtiges gehört in zuverlässige. | Positionen über den zweiten Kanal, Spielstände und Chat über den normalen |
| [Pantel, Wolf 2002](https://doi.org/10.1145/566500.566512), nur Zusammenfassung | Vorausrechnen (Dead Reckoning) eignet sich je nach Art des Spiels verschieden gut. | darum selbst gemessen |
| [VON 2006](https://doi.org/10.1109/MNET.2006.1668400), nur Zusammenfassung | Verbindungen nur zu Nachbarn in der Spielwelt halten den Aufwand je Spieler begrenzt. | nicht umgesetzt, Idee für später |
| [Benford, Fahlén 1993](https://dl.eusset.eu/items/bef6b50b-680a-4a40-8935-991201a19455), nur Zusammenfassung | Wahrnehmung hängt von Aufmerksamkeit und Ausstrahlung beider Seiten ab. | nur die Entfernung übernommen |

## Folgen und Grenzen

- **Trystero kann keinen Kanal ohne Warten.** Wir öffnen ihn selbst auf der Verbindung, die `room.getPeers()` herausgibt. Das ist eine öffentliche Funktion, an Trystero ist nichts verändert. Fehlt der Kanal, geht alles über den normalen.
- **Plötzliche Kurven** kann niemand vorhersagen. Beim Rennen steht eine Figur kurz ein bis drei Meter falsch.
- **Ferne Punkte auf der Karte** sind ungenauer als vorher, bei 50 Spielern bis etwa 5,5 m. Quests und Videochat hängen nur von nahen Spielern ab, dort ist es genauer.
- **Mehr Signaturen:** Bei 50 Spielern unterschreibt jeder Browser rund 30 statt 2 Nachrichten pro Sekunde. Dafür kommen 76 statt 557 an.
- **Video bei schlechtem Netz:** Die Grenze gilt für das Bild. Bei Paketverlust sendet Chrome zeitweise viel mehr, in Tests ohne Grenze bis 923 und mit Grenze bis 1255 kbit/s. Vermutlich prüft Chrome so die Leitung. Geklärt ist das nicht.
- **Neue Räume** müssen zwischen −512 und 1536 m liegen, sonst passt ihr Ort nicht ins Format.
- **Nicht geprüft:** echte Handys, echte WLANs und Mobilfunk, der TURN-Server selbst, Firefox und Safari, mehr als 14 echte Browser.
