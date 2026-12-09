# Avavier

A small low-poly 3D game prototype for exploring a magic fantasy world.

Play: https://jellas20dev.github.io/Avavier/

Built with [Three.js](https://threejs.org/) in a single `index.html` — no build step. NPCs and their dialogue live in the `NPCS` list at the top of the script.

Seasons, weather and festivals are in the `SEASONS`, `MONTH_CLIMATE`, `WEATHER`, `FESTIVALS` and `JOB_SEASONS` tables.
To jump to a moment, add options to the URL, e.g. `?month=10&day=5&hour=11&weather=snow`
(month 0–12, day 1–28, hour 0–24, weather: clear, cloudy, rain, storm, snow, fog).

Money: 1 crown = 20 silver = 240 copper. Prices, wages and who sells what are in `PRICES`, `JOB_PAY`, `GOODS`,
`SPECIAL_ACCOUNTS` and `SHOP`. Press **L** (📒 on phones) to open the village ledger.
