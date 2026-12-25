# Embervale — A Tiny Open World

An original open-world browser game built for the make.fun
"Make the best open world game" bounty. No assets, no network:
the whole valley is drawn and synthesised in code.

Explore a 4800×3600 valley with seven named landmarks
(Ember Town, Windmill Hill, Mirror Lake, Singing Falls,
Old Grove, Lantern Lighthouse, Sunfield Farm) joined by
roads and a river. Follow the five-step Lantern Festival
quest chain: talk to Elder Mara, gather five ember shards,
deliver them to the lighthouse keeper, fetch festival grain
from the windmill, and light the lanterns at home.

- **Move:** WASD / arrow keys · **Run:** Shift
- **Talk / drive the ember-cart:** E
- **Waypoint:** click the world · **Map:** M
- Day/night cycle, wandering villagers, sheep, minimap with
  route guidance, and a golden quest arrow throughout.

## Run

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server.
`main.ts` hands the entry in: it copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`)
and writes `dossier.json`.
