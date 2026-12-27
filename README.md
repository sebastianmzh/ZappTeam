# ZappTeam

Team-App für Sportvereine: Trainings und Spiele, Zu- und Absagen, Aufgebote per WhatsApp.

- `app/` – die Web-App (wird von Netlify ausgeliefert, kein Build nötig)
- `supabase/` – Datenbank-Struktur, der Reihe nach im Supabase SQL-Editor ausführen
- Datenbank: Supabase-Projekt «ZappTeam», Region Zürich

## Lichtband und Vereinsfarben

- `band-*.webp`: Band in ZappTeam-Farben; `band-*-maske.webp`: dieselben Bilder als Farbmaske (Rot = aussen, Grün = Übergang, Blau = Mitte)
- Vereinsfarben stehen in `teams.band_colors` (`supabase/03_vereinsfarben.sql`), leer = ZappTeam-Farben
- Schrift Archivo liegt in `app/` (Lizenz: `archivo-LIZENZ.txt`)

## Aufbau der App

Navigation und Seiten folgen der SC-Zollikon-App: **Start** (Begrüssung, offene Antworten, eine Kachel mit den Terminen der Woche),
**Kalender** (Monat, Filter, Liste), **Team** (Kader, Trainer, Trainingszeiten, zukünftige Spiele) und **Profil**.
Trainer sehen statt Profil die **Leitung** (einladen, eintragen, Vereinsfarben, Profil, Plan).
