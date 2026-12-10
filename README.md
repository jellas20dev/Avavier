# Avavier

A small low-poly 3D game prototype for exploring a magic fantasy world.

Play: https://jellas20dev.github.io/Avavier/

Built with [Babylon.js](https://www.babylonjs.com/) and plain ES modules under `src/`, with no build step.
To play locally, run `npm run dev` (a small server with no dependencies) and open http://localhost:5173.
NPCs and their dialogue live in `src/data/npcs.js`; the tavern's hours, menu, songs and travelers in `src/data/tavern.js`.

Seasons, weather and festivals are in the `SEASONS`, `MONTH_CLIMATE`, `WEATHER`, `FESTIVALS` and `JOB_SEASONS` tables.
To jump to a moment, add options to the URL, e.g. `?month=10&day=5&hour=11&weather=snow`
(month 0–12, day 1–28, hour 0–24, weather: clear, cloudy, rain, storm, snow, fog). `?nocull` draws everything (to compare speed).

Money: 1 crown = 20 silver = 240 copper. Prices, wages and who sells what are in `PRICES`, `JOB_PAY`, `GOODS`,
`SPECIAL_ACCOUNTS` and `SHOP`. Press **L** (📒 on phones) to open the village ledger.

## Credits

Tavern music: "Medieval Happy Music" by [Tunetank](https://tunetank.com/).
