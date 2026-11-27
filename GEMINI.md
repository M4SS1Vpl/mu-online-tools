# Instrukcje projektu M4SS1V MU Tools

## Język i styl komunikacji
- Domyślny język rozmowy i wyjaśnień: **język polski**.
- Nie tłumacz na siłę branżowych pojęć i terminów technicznych (np. *commit*, *deploy*, *endpoint*, *timer*, *boosty*, *speed gaps*).
- Treści w języku angielskim (np. komentarze, dokumentacja, README, maile) twórz wyłącznie wtedy, gdy użytkownik o to poprosi.

## O projekcie
- Projekt: **M4SS1V MU Tools** (Mu Online TOOLS PANEL).
- Stos technologiczny: Czysty HTML5, CSS3, JavaScript (ES Modules).
- Backend / Usługi: Firebase Authentication (Google Sign-In), Google Cloud Firestore (`users`), Google Analytics (`G-H68M65N7FL`).
- Główne moduły:
  - Kalkulator EXP (1-1700 lvl) z bazą `exp_data.js`.
  - Symulator boostów EXP (Seale, Talizmany, Blessingi, Pierścienie, Pety, Party Buffs, Mnożniki, Gold Channel).
  - Boss Timer (dodawanie respawnów, alerty dźwiękowe `sound/`, odliczanie).
  - Wielokrotne Timery (odporne na dławienie kart w tle i autozapis w `localStorage`).
  - Harmonogram Eventów (Blood Castle, Devil Square, Chaos Castle przeliczane z UTC na czas lokalny).
  - Speed Gaps (progi Attack Speed dla klas MU Online).
  - Kwestie prawne: `regulamin.html`, `polityka.html` (kontakt: gwgpolska@gmail.com).
