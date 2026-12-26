# Cabo Punktezähler

Web-App zum Mitschreiben beim Kartenspiel Cabo. Nach jeder Runde trägt man die Kartensummen ein und tippt an, wer Cabo gerufen hat. Die App wertet nach den Regeln der klassischen Fassung oder der zweiten Edition.

Eine Person trägt für alle ein. Die App lässt sich auf dem Startbildschirm installieren und läuft offline. Der Spielstand bleibt im Browser des Geräts.

## Veröffentlichen

Settings → Pages → Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`. Es gibt keinen Build-Schritt.

## Lokal starten

    python3 -m http.server 8000

## Dateien

- `index.html`, `app.js`: Oberfläche und Wertung
- `sw.js`: Offline-Betrieb. Bei Änderungen `CACHE` hochzählen (`cabo-v3` …), damit alle Handys den neuen Stand bekommen. Neue Dateien in `FILES` eintragen.
- `manifest.webmanifest`, `icons/`: Installation
- `fonts/`: Lilita One und Nunito (SIL Open Font License)
