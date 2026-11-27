# src/hooks/

La logica riusabile, senza grafica. Gli hook che muovono qualcosa scrivono variabili CSS sull'elemento invece di cambiare lo stato di React: il movimento lo fa il CSS e React non ridisegna a ogni pixel.

| File | Cosa fa | Chi lo usa |
|---|---|---|
| `useMotionMode.ts` | legge la modalità (`on`, `off`, `xray`) e la funzione per cambiarla | Cursor, FloatingCard, MotionToggle, ThemeToggle, LanguageToggle, Manifesto, Projects |
| `useLanguage.ts` | legge la lingua (`it`, `en`), la funzione per cambiarla e `t()`, che di un testo bilingue dà quello nella lingua corrente | App, tutte le sezioni, PillNav, Preferences, Shape, MotionToggle, ThemeToggle, LanguageToggle |
| `useCursorFollower.ts` | fa inseguire il mouse a un elemento con ritardo morbido (lerp a ogni fotogramma), scrive `--x` e `--y` | Cursor |
| `useMagnetic.ts` | i bottoni magnetici: il bottone con `data-magnetic` più vicino al mouse, entro 60 px dal bordo, si sposta verso di lui (al massimo 12 px per asse) e si ferma 4 px prima di un altro bottone magnetico; scrive `--mag-x` e `--mag-y`; un solo ascoltatore per la pagina, ricalcolo anche con lo scroll; i calcoli puri (`distanceFromEdge`, `magneticShift`, `limitByNeighbours`) hanno i loro test unitari in `useMagnetic.test.ts` | Cursor (Hero, Projects, Contact e ContactForm mettono l'attributo) |
| `useReveal.ts` | aggiunge `is-visible` quando l'elemento entra nello schermo (IntersectionObserver) | About (il titolo), Projects (il titolo; per le schede solo come riserva dove manca `animation-timeline`), Contact |
| `useScrollProgress.ts` | dà da 0 a 1 quanto una sezione è stata scorsa | Manifesto |
| `usePointerTilt.ts` | inclina una scheda verso il mouse, scrive `--tilt-x`, `--tilt-y`, `--glow-x`, `--glow-y` | FloatingCard |
| `useAwayTitle.ts` | con la pagina nascosta (un'altra scheda in primo piano) cambia il titolo della scheda in un richiamo, tornando visibile rimette quello di prima | App |
