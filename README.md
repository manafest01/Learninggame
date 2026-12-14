# Learning Game (Mana Industries)

**Math earns the money. Life spends it.**
A phone-and-PC game for a high schooler (and a parent) to prove 9th–12th grade math and learn money and life skills.

Build plan: https://claude.ai/artifact/XzBhGLkr4YQDSgudFYjDeU

## Phase 1 (this version)
- **Map:** First Apartment (Kitchen, Desk, Mail, Door, Garage) and The Tower (4 floors).
- **Placement test** in The Tower: climbs Algebra 1 → Geometry → Algebra 2 → Pre-Calc & Stats until a floor gets tough. Sets your job and pay.
- **Work shifts:** 5 math questions on your floor = this month's paycheck. More right = more pay.
- **The Desk:** bills on autopay, then you choose groceries, fun and savings.
- **Meters:** Money and Stress react to your choices. Month report shows the 50/30/20 split.
- Locked rooms show what's coming (Kitchen, Mail, Garage, Door).
- Works offline after the first visit. Each player has their own save on the device.

## Independent from Mad Minute
This repo is its own build. Parts were **copied once** from `manafest01/MadMinute` (commit `0c090ac`) and Mad Minute was not changed:
| Copied idea | Where it lives here |
|---|---|
| `shuffle()` (word for word) | `engine/mm-core.js` |
| Question row shape `[right answer first, 3 wrong] + explanation` | `engine/mm-core.js`, `js/mathgen.js` |
| Adaptive placement (climb levels, stop when weak) | `engine/mm-core.js` |
| "Not sure" button | `js/game.js` |
| Offline service worker pattern | `sw.js` |

## How this part works (coding notes)
1. **`js/mathgen.js` — question generators.** Each skill is a function that picks random numbers, builds the question, works out the answer, and adds wrong answers based on real mistakes (flipped sign, forgot to square). The `opts()` helper throws an error if it can't find 3 different wrong answers, and the wrapper at the bottom just tries again with new numbers.
2. **`engine/mm-core.js` — placement.** For each skill: ask Level 1; right → ask Level 2. After the 4 skills on a floor, if the floor scored under half, the test stops. That floor is where you work.
3. **`js/game.js` — the game.** One save object in `localStorage` (key `lg_v1`). Screens are `<section>`s shown one at a time by `show()`. `endMonth()` holds the money and stress rules; all the numbers (jobs, bills, fees) are at the top of the file so they're easy to change.
4. **`js/world-iso.js` — the isometric map.** `iso(x, y, z)` turns a 3D point into a screen point; `box()` draws a 3D block from three shaded faces. Everything is drawn back to front so near things cover far things.
5. **`index.html` — the look.** Screens, colors and the empty `<svg id="world">` the map is drawn into.

## Run it locally
```bash
python3 -m http.server 8790   # then open http://localhost:8790/
```

## Rules
- Bump `VERSION` in `sw.js` and the `?v=` numbers when a file changes, or phones keep the old copy.
- Never rename the save key `lg_v1` or fields inside it — that's players' progress.
- Add a Stage to `ENGINE_HISTORY.md` for every change.
