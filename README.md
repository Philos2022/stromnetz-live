# Stromnetz live

Live-Dashboard zum deutschen Stromnetz mit Auswahl aller 16 Bundesländer: Strommix nach Quelle, Erneuerbaren-Anteil, Börsenstrompreis, Netzfrequenz im Sekundentakt, Stromflüsse mit den Nachbarländern, Regelzonen-Daten der Bundesnetzagentur, DWD-Wetter und -Warnungen, Wind in 100 m Höhe und GrünstromIndex.

Die Seite ist eine einzelne Datei (`index.html`) und ruft die Daten direkt im Browser bei den Quellen ab.

## Proxy (Cloudflare Worker)

Energy-Charts und netzfrequenz.info erlauben keinen Abruf direkt aus fremden Webseiten. Dafür liegt hier ein kleiner Proxy bei (`stromlive-proxy-worker.js`, Einstellungen in `wrangler.jsonc`). Er leitet nur an die freigegebenen Datenquellen weiter und bedient nur diese Seite.

Einrichten: Cloudflare → Workers & Pages → Create application → Import a repository → dieses Repository → Save and Deploy. Danach aktualisiert Cloudflare den Proxy bei jedem neuen Commit selbst. Die Worker-Adresse wird in `index.html` bei `PROXY_DEFAULT` eingetragen (mit `/?url=` am Ende).

Ohne Proxy läuft die Seite weiter: Strommix dann über die Bundesnetzagentur (SMARD), Preis über aWATTar.

## Datenquellen

Fraunhofer ISE · Energy-Charts (CC BY 4.0) · Bundesnetzagentur | SMARD.de (CC BY 4.0) · Deutscher Wetterdienst über Bright Sky · Open-Meteo (CC BY 4.0) · aWATTar (EPEX Spot) · Corrently GrünstromIndex · netzfrequenz.info. Die Rechte an den Daten liegen bei den jeweiligen Quellen.

Unabhängiges Informationswerkzeug, kein offizielles Portal eines Netzbetreibers. Alle Angaben ohne Gewähr.

## Rechte

© 2026 Philipp Uphoff. Idee, Konzept und Gestaltung. **Alle Rechte vorbehalten.**
Dieses Repository steht unter keiner offenen Lizenz. Weitergabe, Vervielfältigung, Veränderung oder Nachbau nur mit schriftlicher Zustimmung des Rechteinhabers.
