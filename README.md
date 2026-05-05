# Sonic Reality :: Unhinged Edition

A 2D side-scrolling racer with a 7000-pixel rolling-hills course, rings, badniks, power-ups, a mountable golf kart, a dragon mid-race flyby, screen shake, slow-mo, combo popups, particle blowouts, programmatic chip-tune SFX, and a portrait "TikTok mode" toggle. HTML5 + Canvas + a single `game.js`. Drop-and-play.

## How to play

1. Open `index.html` in a modern browser (or run `python3 -m http.server 8766` and visit http://localhost:8766).
2. Press **Enter** on the title screen.
3. Pick a runner (Left/Right + Enter). All four are unlocked from the jump because you said you're rich.
4. **Race** to the finish line. Collect rings, stomp badniks, grab power-ups, mount the golf kart, dodge fireballs, beat the time limit and the CPU racers.

## Controls

| Key | Action |
| --- | --- |
| Left / Right | Run |
| Space | Jump (hold mid-jump as Your Son to hover up to 5s) |
| Enter | Confirm menus / start race |
| R | Restart after race |
| T | Toggle portrait "TikTok mode" (450x800) |
| M | Mute |

## Characters

| Runner | Cost | Ability |
| --- | --- | --- |
| Your Son | Free | Hovers 5s if you hold Space mid-jump |
| Tails | 1000 rings | Twin-tail jump — 2x jump height |
| Knuckles | 1000 rings | Smashes badniks just by touching them |
| Super Sonic | Unlocks at 1000 lifetime rings | Golden aura, 1.5x jump, plows through badniks |

> **Starting bonus**: 10,000 rings are dropped into your bank on first load, and all four characters are unlocked. (One-time grant flagged via `richBonusV2` in `localStorage`.)

## Power-ups

Floating `?` boxes drop one of:

- **Speed shoes** — 2x speed for 5s with a flame trail
- **Bubble shield** — absorbs one hit
- **Ring magnet** — vacuums nearby rings for 8s
- **Star** — 5s of rainbow invincibility, kills badniks on contact

## Golf kart

Parked between the first and second hills around `x ≈ 2050`. Touch it to **mount up**. While riding:

- 1.7x speed
- Plows through badniks like Knuckles
- 0.55x jump (carts can't really jump, sorry)
- The kart absorbs the first incoming hit (badnik or fireball) — kart wrecks, you keep racing

## The course

A 7000-pixel rolling course with six cosine-curved hills, seven jump platforms (between the hills), rings strung in arcs over platforms and trails along hilltops, six patrolling badniks, six power-up boxes (some floating high above the big hills as risk-reward bonuses).

Around the 50% mark, an emerald dragon enters from the right and drops three arcing fireballs as it flies past.

## Files

- `index.html` — shell, HUD pills, title/select overlays, styling
- `game.js` — entire game (scenes, terrain physics, particles, audio, entities)
- `assets/` — generated hero art (title backdrop, dragon, power-up icons, golf kart)
- `TODO.md` — roadmap (most of it now shipped)

## Tech notes

- Plain ES classes, single-file. No build step, no bundler.
- Terrain is computed via cosine-curved bumps on top of a base ground line. Player / CPUs / badniks / kart all snap to `getGroundY(worldX)`.
- All sound effects are synthesized with WebAudio at runtime — zero audio files.
- Frame-rate independent: physics uses `dt` from `performance.now()`.
- `localStorage` key: `sonicReality_v1`. Clear it to reset progress (you'll re-receive the 10k starting bonus on next load).
