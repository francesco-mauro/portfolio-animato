# src/styles/

I CSS globali, importati una volta da `main.tsx`. Lo stile dei singoli pezzi sta invece nei `*.module.css` accanto ai componenti.

| File | Cosa fa |
|---|---|
| `tokens.css` | le variabili del design: colori, font, raggi, ombre, le due curve di animazione (`--ease-out-back` e `--ease-soft`); sotto `[data-theme='dark']` i colori del tema scuro e la durata del passaggio con le View Transitions |
| `global.css` | reset leggero, font del body, cursore nascosto dove c'è un mouse, la classe `.reveal` per le entrate allo scroll, lo spostamento dei bottoni magnetici (`[data-magnetic]`, con `translate` dalle variabili di `useMagnetic` e il rimbalzo della curva Out back, tolto con `prefers-reduced-motion`; un bottone con una sua `transition` nel CSS Module ripete lì `translate`), l'anello del focus da tastiera (`:focus-visible`, scuro fuori e chiaro dentro, che entra stringendosi) e il link «Salta al contenuto» (`.skip-link`), lo stop di tutte le animazioni in modalità Off e con `prefers-reduced-motion` |
| `xray.css` | la vista X-ray: contorno tratteggiato ed etichetta (`::after` con `attr(data-xray)`) su ogni elemento che ha `data-xray`; se dentro c'è una parte che ruota o si inclina, segnata con `data-xray-outline`, il contorno passa a lei e l'etichetta resta dritta sul contenitore |
