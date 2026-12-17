# science-island

Grade 6 science review game (single file: `index.html`).

## Semester switch
Near the top of the game code (search for `SEM1_OPEN`):

```js
const SEM1_OPEN=false;
```

- `false`: Semester 1 areas (Units 0–3) are closed. Students play the Semester 2 areas: Weather Station (Unit 4), Rock Canyon (Unit 5) and Quake Ridge (Unit 6).
- `true`: Semester 1 areas open again. Nothing was deleted, so all Semester 1 content and student progress come back.

While `SEM1_OPEN` is `false`, the Semester 1 buildings, signs, pads and map marks are hidden and cannot be walked into. Their code is all still in the file.

## Weekly unlock (Semester 2)
Search for `UNLOCKED_WEEK`. It is the one number to change each week:

```js
const UNLOCKED_WEEK=0;
```

Weeks follow the Semester 2 calendar:

| Week | Starts | What opens |
|---|---|---|
| 0 | | Nothing. All Semester 2 areas closed |
| 1 | Mon 4 Jan | Weather Station (Unit 4): Earth's system, atmosphere |
| 2 | Mon 11 Jan | Unit 4: water in the atmosphere, clouds |
| 3 | Mon 18 Jan | Unit 4: severe weather, Earth's interior; Levels 4–5 |
| 4 | Mon 25 Jan | Rock Canyon (Unit 5): types of rocks, rock cycle |
| 5–6 | 1–12 Feb | Tet holiday (nothing new) |
| 7 | Mon 15 Feb | Unit 5: weathering, erosion, deposition |
| 8 | Mon 22 Feb | Unit 5: review; Levels 4–5 |
| 9 | Mon 1 Mar | Quake Ridge (Unit 6): continental drift, ocean floor |
| 10 | Mon 8 Mar | Unit 6: plates on the move, earthquakes |
| 11 | Mon 15 Mar | Unit 6: building to last, volcanoes; Levels 4–5 |

Each question has a week tag (`w:`). A question only appears once its week is open, in the levels, Quick-Fire, Sort Rush, Memory Match and Mr. Ben. A locked area shows a glass dome and a sign with its opening week.

## Closing the whole game
Search for `CLOSE_AT`. `0` means open, `1` means closed right now (set on 17 Dec). Put a time there, for example `Date.UTC(2026,11,8,5,0,0)`, to close the game at that moment.

## Private answer tracking
Answers go only to the teacher's Google Sheet. Semester 2 answers use new columns (Y to AG).
`apps-script/Code-v3.gs` is the sheet script that saves them. Paste it into the Sheet's Apps Script and deploy a new version.
