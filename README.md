# San Andreas browser game

San Andreas in the browser, with an experimental invite-only online room mode. Start the campaign or continue from a saved checkpoint. [Play the published single-player build on GitHub Pages](https://sir-teo.github.io/web-gta/)

## Play

| Action | Keyboard and mouse |
| --- | --- |
| Move, sprint, jump, crouch | WASD, Shift, Space, C |
| Aim, fire, cycle weapons | Right mouse, left mouse or Ctrl, Q/E or mouse wheel |
| Camera, map, pause | V or Home, M, Escape |
| Enter or exit a vehicle | F |
| Drive | W/S for pedals, A/D to steer, Space for handbrake, H or Caps Lock for horn |
| Recruit and command a crew | Aim at a Families member and press G or H. With a crew, G follows and H holds position. |

Weapons reload automatically. Use the map to set a waypoint. In flight, W/S changes throttle, Arrow Up/Down controls pitch, A/D banks, Q/E steers the rudder, and G toggles retractable gear. Use T to switch the Hydra's flight mode.

Choose **Start Game → New Game** to play the opening. Existing saves are kept. At a save point, choose a slot and confirm. To continue, choose **Start Game → Load Game** and select a save. Personal slots belong to this browser and site.

Start Game also plays one of the original loading cues. The [startup media guide](docs/ASSETS.md#startup-movies-and-music) explains how to use local copies of the optional logo and title movies.

## Playing on a phone or tablet

- Walk with the left stick and drag on the right to look. Tap the weapon icon to cycle forward or swipe left to cycle back.
- The controls change for driving, flying, swimming, shops, and cutscenes. Tap the radar to open the map.
- Use **Controls** to adjust the layout, steering and sensitivity. Use **Display** to adjust graphics, population, subtitles, and radar.
- Add `?touch=1` to force touch controls or `?touch=0` to hide them. Bluetooth gamepads and paired keyboards also work.
- On an iPhone, use **Share → Add to Home Screen** for a standalone window. Once installed and played online, the game can reopen offline and use its cached content.

## Development

```sh
npm install
npm run party
```

In a second terminal, start the game page:

```sh
npm run dev
```

Open the printed Vite address and choose **Play with friends → Create room**. Share the shown room code; friends choose **Join by code**. The room server listens on port 8787. On the same Wi-Fi, a friend can open the host computer's LAN address. Players need a reachable party server; for a published HTTPS game page, set `VITE_PARTY_SERVER` to a secure WebSocket (`wss://`) endpoint, usually provided by a reverse proxy. Invite links carry the room code and server address.

Rooms support up to four players and share player positions and headings. The room host publishes saved checkpoints to the room; each friend's browser stores a copy in a reserved **Shared room save** slot, leaving their personal slots intact. Use the invite link before starting, then choose **Start Game → Load Game → Shared room save**. If a friend is already playing, they need to reload and load that slot to apply a newer shared checkpoint. Active mission scripts still run separately on each browser, so this shares saved campaign progress rather than synchronizing a live co-op mission.

The active room keeps its latest checkpoint in server memory. Every participant also keeps a browser copy, so if the free service wakes with an empty room after sleeping, create a new room from any participant's browser to publish that copy again.

## Render deployment

The root `render.yaml` deploys the built game and its room server together as one Node web service. To publish it, connect a Git repository containing this file to Render, create a Blueprint from that repository, and deploy it. The resulting `onrender.com` address serves the game and its secure room connection. Render's free web service spins down after 15 minutes without traffic and can take about a minute to wake up again.

Use `npm run build` for static hosting. GitHub Pages uses `BASE_PATH=/web-gta/`. The development server has the same campaign menu. Open **Controls** for the local texture and model workshops. The local sandbox at `/?direct-play` also includes the aircraft launcher on the map and the developer equipment menu. See the [entry page checks](docs/research/gameplay-audit/entry-page.md) for the simulation shortcuts and startup measurements.

- [World packaging](docs/static-world-content.md) and [asset provenance](docs/ASSETS.md)
- [Mission tools](docs/port/README.md) and [campaign status](docs/port/STATUS.md)
- [Open gameplay gaps](docs/GAPS_CHECKLIST.md) and [fidelity evidence](docs/FIDELITY_AUDIT.md)

## Verification

```sh
npm test
npm run test:browser
npm run test:production
```

Browser tests use an owned development server on port 5189 by default. Set `PW_PORT` for a separate checkout, `PW_WORKERS=1` for serial runs, or `PW_CHROMIUM_EXECUTABLE` to use another Chromium installation. The production smoke test checks the built game under `/web-gta/`. Test screenshots go to the ignored `artifacts/` directory.
