# Cabo Punktezähler

Web-App zum Mitschreiben beim Kartenspiel Cabo. Nach jeder Runde trägt man die Kartensummen ein und tippt an, wer Cabo gerufen hat. Die App wertet nach den Regeln der klassischen Fassung oder der zweiten Edition.

Sie lässt sich auf dem Startbildschirm installieren. Zwei Spielarten:

- **Alles auf diesem Handy:** Eine Person trägt alles ein, auch offline. Der Spielstand bleibt im Browser.
- **Zusammen online:** Die Spielleitung legt die Regeln fest und lädt per Code, Link oder QR-Code ein. Die anderen tragen ihre Punkte selbst ein oder schauen zu. Dafür braucht es Firebase.

## Veröffentlichen

Settings → Pages → Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`. Es gibt keinen Build-Schritt.

## Online-Modus einrichten

1. Auf https://console.firebase.google.com ein Projekt anlegen (kostenloser Spark-Tarif).
2. Authentication → Anmeldemethode → „Anonym“ aktivieren.
3. Firestore Database anlegen, im Produktionsmodus, Region in Europa.
4. Firestore → Regeln: den Inhalt von `firestore.rules` einfügen und veröffentlichen.
5. Projekteinstellungen → Meine Apps → Web-App hinzufügen. Die angezeigte `firebaseConfig` in `firebase-config.js` eintragen, statt `null`.

Die Werte aus Schritt 5 sind keine Geheimnisse und dürfen im öffentlichen Repo stehen. Den Zugriff begrenzen die Regeln aus Schritt 4.

Wer einen Spielcode kennt, kann Namen und Punkte dieses Spiels lesen. Ein Online-Spiel bleibt gespeichert, bis die Spielleitung in den Einstellungen auf „Alles auf diesem Handy“ wechselt.

## Lokal starten

    python3 -m http.server 8000

## Dateien

- `index.html`, `app.js`: Oberfläche und Wertung
- `online.js`, `firebase-config.js`, `firestore.rules`: Online-Modus
- `sw.js`: Offline-Betrieb. Bei Änderungen `CACHE` hochzählen (`cabo-v2` …), damit alle Handys den neuen Stand bekommen. Neue Dateien in `FILES` eintragen.
- `manifest.webmanifest`, `icons/`: Installation
- `vendor/`: Firebase (Apache 2.0) und qrcode-generator (MIT)
- `fonts/`: Lilita One und Nunito (SIL Open Font License)
