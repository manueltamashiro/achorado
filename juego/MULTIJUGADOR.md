# ACHORADO — Multiplayer plan («JUGAR CON UN PATA»)

> Status: **plan, nothing implemented yet** (2026-12-03).
> Request: «plan for multiplayer in achorado — two users can be in the same map and see each other».

## 1. Goal and scope

**MVP (phases 0–1):** two people open the game on their own machines, join the same room, and when both are on the
same level they see each other's Alexander walking, running, jumping, swinging, getting hit and dying, in real time. This works in
every view: top-down 2D, isometric 3D (`ISO3D.md`) and first person (`PRIMERA-PERSONA.md`).

**Real co-op (phase 2):** the two players share **one** world: the same zombies, the same hits, the same corpses.

**Out of scope for now:** more than 2 players, PvP, matchmaking with strangers, accounts, cross-save.

## 2. What the code base means for this

Facts from reading the engine that drive the design:

| Fact | Where | Consequence |
|---|---|---|
| The game is static files on GitHub Pages and has to keep working from `file://`. No server exists. | `CLAUDE.md`, `SPEC.md`, `.github/workflows/pages.yml` | Something outside Pages has to relay messages. Section 4 covers the options. |
| No dependencies, no npm, classic scripts sharing `window.ACH`. | `SPEC.md` «Reglas técnicas» | The client is plain JS (`WebSocket`/`BroadcastChannel` are built into browsers). The relay server also uses no npm packages. |
| Fixed 60 Hz step in `game.js` `frame()` → `update(STEP)`. | `js/engine/game.js:325`, loop at `:824` | The send and receive points go in the `'playing'` branch. Snapshot rate is decoupled from the step. |
| There is exactly one player: `G.player`, built by `ACH.ent.makePlayer()`. **971 references in 96 files.** | `js/engine/entities.js:231`, everywhere | Phase 1 adds remote players **next to** `G.player` without touching it. Making the world truly shared (phase 2) is the expensive part. |
| The simulation uses `Math.random` freely (zombie AI, spawns, level scripts). | `zombies.js`, `entities.js`, `js/miraflores/*.js`… | **Lockstep / deterministic sync is not viable.** A shared world has to be host-authoritative. |
| Static map layout is seeded and deterministic. | `world.js:84`, `:361`; `world-cerro.js` | Both clients build the same streets and buildings with no sync. Movable props (carts, barrels) diverge until phase 2. |
| The renderer puts everything in one y-sorted list. The player goes in as `{y, player: p}` and is drawn by `drawPlayerTo(g, p, G, cx, cy)`. | `render.js:1569`, `:1606`, `:1681` | A remote avatar shaped like a player object can be pushed into the same list and drawn by the same code. |
| The iso 3D view takes its scene from `render.isoScene(G)` (same list format). | `render.js:1904`, `:1913` | One hook in `isoScene` puts remote avatars in 3D too. |
| First person collects its own billboards (zombies, NPCs). | `primera.js:780–800` | Needs its own small hook. |
| `playerSprite(p)` asks `ACH.inter.slingPose(ACH.G)` and `ACH.armas.pose(p)`, both of which read **local** state. | `render.js:1386` | Remote avatars carry their pose in the snapshot. `playerSprite` must skip those lookups when `p.remote`. |
| The character look (`aspecto.js`) recolors the shared Alexander canvases **in place**. Only one look exists per page. | `aspecto.js`, `PERSONAJE.md` | Without new work, the partner would wear *your* colors. Phase 1 adds a per-look recolored copy cache. |
| Each district is its own HTML page (`miraflores.html`, `barranco.html`…). The level id comes from `hereId()`. | `game.js:636` | Changing district reloads the page, so the room code has to survive navigation (`sessionStorage` + `?sala=`). "Same map" means the same `page + level`. |
| Spanish text has to be translated to EN/JA, and the check fails otherwise. | `IDIOMAS.md`, `tools/i18n-check.js` | Every new UI string goes into the `js/idiomas/*` dictionaries. |

## 3. Architecture

```
 ┌──────────── browser A ────────────┐         ┌──────────── browser B ────────────┐
 │ game.js ─ update(STEP) ─┐         │         │         ┌─ update(STEP) ─ game.js │
 │                         ▼         │         │         ▼                         │
 │  ACH.red (red.js)   send 15 Hz ───┼──relay──┼──► recv → ACH.avatares            │
 │   · transport (local | ws)        │         │          · buffer + interpolate   │
 │   · protocol v1, validation  ◄────┼─────────┼─── send   · draw in 2D / iso / 1P │
 └───────────────────────────────────┘         └───────────────────────────────────┘
```

New files (classic scripts, loaded before `game.js` on every level page, inlined by the existing `build*.sh`):

| File | Owns | API sketch |
|---|---|---|
| `js/engine/red.js` | Room and transport, protocol, encode/decode, validation, ping. Knows nothing about drawing. | `ACH.red = { create(name), join(code, name), leave(), on(evt, fn), send(type, data), peers(), me(), state(), rtt() }` |
| `js/engine/avatares.js` | Remote players: snapshot buffer, interpolation, avatar objects that look like players, name tags, off-screen arrow, remote SFX. | `ACH.avatares = { list(G), update(G, dt), drawTags(ctx, cx, cy), reset() }` |
| `servidor/sala.js` (outside `juego/`, not in `dist/`) | A plain relay. No npm. | `node servidor/sala.js [port]` |
| `servidor/worker.js` | The same relay as a Cloudflare Worker + Durable Object, for internet play from GitHub Pages. | deploy with `wrangler` |

Small hooks in existing files, each a guarded `tryCall` that does nothing when `red.js` is absent:

- `game.js`: in `'playing'` and `'dead'`, call `ACH.avatares.update(G, dt)`. On level load (`ACH.levelHooks`), call `ACH.red.send('hola', …)` with the new `hereId()`. Expose `hereId` on `ACH.game`.
- `render.js`: in `render()` and `isoScene()`, push `{y: a.y, player: a}` for each `ACH.avatares.list(G)`. In `playerSprite(p)`, if `p.remote` use `p.pose` / `p.sling` from the snapshot and skip `inter.slingPose` / `armas.pose`. Draw name tags after the world layer.
- `iso3d.js`: confirm that the player card path takes any `p` and not `G.player`. Line `:1138` currently projects `G.player` for the camera only, which is fine.
- `primera.js`: add remote avatars to the billboard list next to zombies (`:790`).
- `aspecto.js`: add `ACH.aspecto.paintFor(look, canvas)`, which returns a cached recolor of the **pristine** canvas (`__aspecto0`) for another look. Key the cache by look string. Only Alexander canvases are affected, so it stays small.
- `pausa.js` / `partida.js` (title menu): add the room UI (section 6).

## 4. Transport: how two browsers reach each other

GitHub Pages can only serve files, so a third party has to pass messages. Options considered:

| Option | Works over the internet | Infra | Notes |
|---|---|---|---|
| **A. `BroadcastChannel`** (two tabs, same browser) | no | none | **Build this first.** It is the dev and test transport, and it lets the automated test run with no server. |
| **B. WebSocket relay** (dumb room server) | yes, always | one small server | **Recommended for real play.** Simple, works behind any NAT. 2 × 2 KB/s per room is nothing. |
| C. WebRTC P2P, signaling through B | yes, ~85 % of NATs | B + STUN (+ TURN for the rest) | Lower latency and no relay bandwidth. Worth it only if ping through B feels bad. Phase 3. |
| D. WebRTC with copy-paste offer codes | yes, ~85 % | STUN only | No server, but the UX is clunky (long codes in both directions) and it still uses Google's STUN. Not recommended. |
| E. Third-party realtime services (PeerJS cloud, Firebase…) | yes | external | Breaks the no-dependencies rule and sends player data to a third party. No. |

**Relay design (`servidor/sala.js` and `worker.js`, same protocol):**
- `wss://<host>/sala/<CODE>`. Codes are 5 characters from an alphabet with no ambiguous letters (e.g. `CUY7K`). Rooms are created on first join and dropped when empty.
- **Max 2 peers per room** (configurable later). A third join gets `{t:'llena'}`.
- The relay assigns peer ids (`1`, `2`) and forwards every frame to the other peer. It never parses game data beyond the size limit.
- Limits: 2 KB per message, 60 messages/s per socket, 30 s idle timeout, ping every 10 s. It logs nothing about content.
- The Node version implements the WebSocket handshake and framing by hand (about 150 lines, `http` + `crypto` only), so `npm` is never needed.
- Hosting choice: **see open question Q1.** Recommendation: a Cloudflare Worker with a Durable Object per room (free tier, `wss`, no machine to look after). `node servidor/sala.js` covers LAN parties and local testing.
- The client picks the relay from `ACH.red.CFG.relay`, which `?red=wss://…` can override. `?red=local` forces `BroadcastChannel`.
- A page served over `https` (GitHub Pages) needs `wss://`. From `file://`, `ws://localhost` also works.

## 5. Protocol v1

JSON for readability. Positions are rounded to integers and angles to centi-radians. Switch to a binary encoding only if it becomes necessary in phase 2.

| Type | When | Payload |
|---|---|---|
| `hola` | on join, on every level load, when the look changes | `{v:1, name, look:{piel,pelo,polo,short,sandalias,guitarra,titina}, page, level, lang}` |
| `yo` | **15 Hz** while `playing` or `dead`, and right away on a state change | `{s, t, x, y, z, dir, fa, mv, run, atk, wk, pose, sling, bird, hp, hurt, held, sick, invis, dash}` (`s` = sequence, `t` = sender game clock) |
| `ev` | one-shot events | `{k:'swing'\|'hurt'\|'death'\|'respawn'\|'jump'\|'win'\|'emote', x, y, …}`, for remote SFX and toasts |
| `chau` | on leave or `pagehide` | `{}` |
| `ping` / `pong` | every 2 s | `{t}`, for the RTT shown in the HUD |

Rules:
- **Validation on receive:** drop unknown types, clamp numbers to the map bounds, whitelist `dir`, `pose`, `wk` and look ids against `ACH.aspecto.OPC`, cut `name` to 12 characters, and only ever render names with `textContent`. A bad or malicious peer must not be able to throw inside the game loop. Everything sits in `try/catch`, like the audio code.
- **Version:** a mismatched `v` shows «TU PATA TIENE OTRA VERSIÓN DEL JUEGO» and nothing is rendered.
- **Same map check:** avatars render only when `peer.page === me.page && peer.level === me.level`. Otherwise the HUD says «Tu pata está en Miraflores» (with the level name).

Bandwidth: a `yo` message is about 150 bytes × 15/s, or about 2.3 KB/s each way.

## 6. UX

- **Title menu ▸ JUGAR CON UN PATA** (and the same entry under Pause ▸ OPCIONES):
  - **CREAR SALA** → shows the code big, plus a copyable link `…/index.html?sala=CUY7K`. «Esperando a tu pata…»
  - **UNIRSE** → a 5-character input (on-screen keyboard on touch, see `tactil.js`).
  - **NOMBRE** → defaults to «Alexander». Stored in `localStorage['achorado.red.v1']`.
- Opening a `?sala=CODE` link joins straight away (the name prompt appears the first time).
- The room code lives in `sessionStorage`, so travelling to another district page reconnects to the same room by itself.
- **HUD** (HTML, chicha style, under the bars): partner name, a colored dot (green < 120 ms, yellow < 250 ms, red above), and «Tu pata está en …» when the levels differ.
- **In the world:**
  - a pixel-font name tag above the partner's head
  - a small ring of a fixed partner color under their feet, so two Alexanders with the same look can still be told apart
  - an **edge-of-screen arrow** pointing to the partner when they are off camera
- **Toasts:** «¡Llegó tu pata!», «Tu pata se fue», «A tu pata se lo comieron».
- Pause never freezes the partner. In phase 1 each simulation is independent anyway. Phase 2 has its own rule (section 8).

## 7. Phase 1 details: seeing each other

**Avatar object** (`avatares.js`): a plain object with the fields `drawPlayerTo` and `playerSprite` read:
`{remote:true, id, x, y, z, dir, faceAng, moving, running, animT, atkT, jumpT, hp, hurtT, bird, held, sickT, invisT, pose, sling, look}`.
`animT` is advanced locally from `moving`/`running` so the walk cycle stays smooth whatever the packet rate. `atkT` restarts from 0 when an `ev:swing` arrives.

**Interpolation:** keep a 0.5 s buffer of `yo` snapshots and render at `now − 100 ms`, lerping `x`, `y`, `z` and `faceAng`. If the buffer runs dry, extrapolate for up to 150 ms, then hold. If the jump is over 64 px (teleport, respawn, door), snap. After 5 s with no packets, show a fading «sin señal» tag. After 15 s, drop the avatar.

**Look:** `ACH.aspecto.paintFor(peer.look, canvas)` is applied inside `drawPlayerTo` when `p.remote` and the looks differ. A Map of `canvas → recolored copy` per look string; the first draw costs about the same as one look change today. HD art (`hd.js`) gets the same treatment through `aspecto.hdPaint`.

**Remote SFX:** `ev:swing`, `ev:hurt` and `ev:death` play through the existing `ACH.audio.emit(name, {x, y})`. It is already positional, so a far-away partner sounds far away.

**Known limitation, stated plainly:** in phase 1 each player still has **their own zombies**. You will see your partner swinging at zombies that do not exist on your screen, and they will not see yours. This is enough to test the networking, the avatars and the feel, but it is not co-op. Phase 2 fixes it.

## 8. Phase 2: a shared world (real co-op)

**Model: host-authoritative.** The room creator is the **host** and runs the full simulation. The guest:
- **owns its own Alexander**: it moves locally with no input lag and sends `yo` as in phase 1. The host trusts it, since this is a friends-only game.
- **does not simulate** zombies, NPCs, loose items, fire or level scripts. It renders what the host sends.
- sends **intents** to the host: `golpe {x,y,ang,wk,dmg,range,arc}`, `ruido {x,y,r}`, `tiro {kind,x,y,vx,vy}`, `titina {q}`, `uso {propId}`.
- applies **outcomes** the host sends back: `mordida {dmg, kbx, kby}`, `toast`, `xp`, `drop`.

New host → guest messages:
- `mundo` at 10–15 Hz: the zombies near either player (`id, type, x, y, st, hp, flip, anim, hd`), with delta and visibility culling. Probably switch this one to a binary `ArrayBuffer` (about 12 bytes per zombie).
- `props`: diffs only (broken lamp, moved cart, opened door).
- `ev`: hits, kills, horde, boss events.

**Engine refactor needed (the big part).** This is where the 971 `G.player` references matter:
1. **Zombie targeting.** In `zombies.js`/`entities.js`, everything that reads `G.player` for chase, sight, bite or "nearest" has to go through `ACH.ent.players(G)` (the local player plus guest proxies) and pick the nearest living target. A bite on a proxy turns into a `mordida` message.
2. **Hits.** `hitZombie` is already one function. On the host, run it for guest `golpe` intents using the same arc and weapon math (`aimAssist`, `curWeapon`), with the guest's position.
3. **Noise.** `emitNoise` is already one function. Guest `ruido` intents call it on the host.
4. **Per-client vs shared systems.** Triage each module:

| Shared (host runs it, guest renders) | Per client (stays local) | Off in co-op for now |
|---|---|---|
| zombies, respawn, corpses, horde (`zombies.js`, `entities.js`) | HUD, camera, hitstop, shake, post-FX, views | the Miraflores / Barranco boss scripts (phase 2b) |
| loose items, throwables, molotov and fire (`armas.js`, `tirables.js`, `fuego.js`) | inventory, equipment, skills, XP (`inventario.js`, `equipo.js`, `habilidades.js`) | the room (`base.js`, H key) while the partner is online |
| props and interactions (`interaccion.js`, `puertas.js`) | music mood (computed from the replicated zombies) | cinematics (`cine/*`): both watch their own copy |
| NPCs: dogs, cats, señoras, vendors | Titina's own flight (her Q effect on zombies is a host intent) | |
| night / day clock (`noche.js`) | save game (`partida.js`): each player keeps their own | |

5. **Pause in co-op:** the host's pause freezes the world for both, and the guest sees «TU PATA PAUSÓ». The guest's pause only opens the menu and the world keeps going. Same rule for the inventory, which today freezes the sim (`game.js:344`).
6. **Death and win:** a dead player respawns at the last rest point as today. The level is won when **both** reach the exit, or when one arrives and the other is less than 200 px away. The HUD says «Espera a tu pata en la escalera».
7. **Host leaves:** the guest gets «Tu pata cerró la sala» and carries on in single player from its last `mundo` snapshot (it becomes its own host).

Do the refactor in steps that each keep single player identical: first `ACH.ent.players(G)` returning `[G.player]`, landed and smoke-tested with no visible change, and only then the network roles.

## 9. Phase 3 (later, optional)

- WebRTC data channel with the relay as signaling only, for lower latency.
- 3–4 players (the room limit, partner colors, HUD list).
- Co-op mechanics: lift a downed partner («¡LEVÁNTATE, CAUSA!»), shared Titina distraction combos, a quick-chat wheel («¡AQUÍ!», «¡CORRE!», «GRACIAS, CAUSA»).

## 10. Testing

- **`tools/multi-test.js`** (Playwright, same style as `smoke-test.js`): two pages in one browser context with `?sala=TEST1&red=local`. It calls `ACH.debug.start()` on both, teleports A, and checks that B's `ACH.debug.red.peers()[0]` is within 2 px of A after 300 ms. It also checks the avatar is in B's render list, then repeats with `?iso=1` and `?vista=1p` with zero JS errors. It runs a second time against `node servidor/sala.js` on a random port to cover the `ws` transport.
- **Fuzz:** feed `ACH.red._recv()` garbage (NaN, huge numbers, unknown look ids, 10 KB names) and require no exception and no avatar outside the map.
- **Latency sim:** a `?red=local&lag=150&loss=5` option in the local transport, to tune the interpolation by eye.
- **Single player regression:** `smoke-test.js` and `i18n-check.js` unchanged and green. With no room joined, `red.js` must not open any connection.
- **Manual:** `cd juego && python3 -m http.server 8000`, open `http://localhost:8000/index.html?sala=PRUEBA&red=local` in two tabs side by side.

## 11. Milestones

| # | Deliverable | Done when |
|---|---|---|
| M0 | `red.js` with the `local` transport, protocol v1, validation, `ACH.debug.red` | Two tabs exchange `hola`/`yo`; fuzz test passes |
| M1 | `avatares.js` in top-down 2D: interpolation, name tag, ring, edge arrow, remote SFX | You see the other tab's Alexander move and swing smoothly |
| M2 | Iso 3D + first person + per-look recolor | Same, in all three views, each player in their own colors |
| M3 | Room UI (create / join / link / name), HUD dot, toasts, EN/JA strings | `i18n-check` green; join by link works across a district change |
| M4 | `servidor/sala.js` + `worker.js`, `ws` transport, `multi-test.js` | **Two machines on the internet see each other. The original request is met.** |
| M5 | `ACH.ent.players(G)` refactor (no behavior change) | Smoke test identical; single player plays the same |
| M6 | Host-authoritative zombies + hits + noise + bites | Both players fight the same zombies on the Gambetta |
| M7 | Remaining shared systems (props, throwables, fire, NPCs), pause/win/leave rules, then the other levels | Co-op through Gambetta → Cerro |

## 12. Open questions for the owner

- **Q1. Where does the relay run?** (a) Cloudflare Worker, free and recommended (needs a Cloudflare account and a one-time `wrangler deploy`). (b) Your own VPS or home machine running `node servidor/sala.js`. (c) LAN / same computer only for now (no server, only `BroadcastChannel` and the local Node relay).
- **Q2. Is phase 1 (see each other, separate zombies) worth shipping publicly on its own,** or should it stay behind `?sala=` until phase 2 makes it real co-op?
- **Q3. Co-op rules:** win when both reach the exit? Shared or separate money and loot drops? Should the guest's progress count in their own save?
- **Q4. Name for the mode in game:** «JUGAR CON UN PATA», «DE A DOS», «CON LA COLLERA»…?
