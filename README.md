# science-island

Grade 6 science review game (single file: `index.html`).

## Semester switch
Near the top of the game code (search for `SEM1_OPEN`):

```js
const SEM1_OPEN=false;
```

- `false`: Semester 1 areas (Units 0–3) are closed. Students play the Semester 2 areas: Weather Station (Unit 4), Rock Canyon (Unit 5) and Quake Ridge (Unit 6).
- `true`: Semester 1 areas open again. Nothing was deleted, so all Semester 1 content and student progress come back.

## Closing the whole game
Search for `CLOSE_AT`. `0` means open. Put a time there, for example `Date.UTC(2026,11,8,5,0,0)`, to close the game at that moment.

## Private answer tracking
Answers go only to the teacher's Google Sheet. Semester 2 answers use new columns (Y to AG).
`apps-script/Code-v3.gs` is the sheet script that saves them. Paste it into the Sheet's Apps Script and deploy a new version.
