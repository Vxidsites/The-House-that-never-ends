# The House Never Ends

A first-person psychological horror game that runs in the browser. It is built with three.js and plain ES modules, with no build step.

You wake up in a locked bedroom in an unfamiliar house. You get out, and find that the house was only the first test. Beyond it are a concrete maze, an abandoned underground research facility, and a man who has been watching, learning and adapting the whole time.

Five chapters · five endings · adaptive stalker AI · working surveillance network · moving maze · procedural audio and art.

---

## Running it

ES modules need to be served over `http://`. Opening `index.html` directly from disk won't work. Pick one of these:

```bash
# Node (no dependencies)
node server.js            # → http://localhost:8080

# or Python
python3 -m http.server 8080

# or any static server
npx serve .
```

Open the URL in a current desktop browser: Chrome, Edge, Firefox or Safari. Click once to start, since browsers need a click before they allow audio and mouse lock. Headphones are recommended.

**Requirements:** a WebGL-capable desktop browser with a keyboard and mouse. You don't need to install any packages, because three.js is included in `vendor/`.

## Controls

| Key | Action |
|---|---|
| W A S D / arrows | Move |
| Mouse | Look |
| Shift | Sprint (loud, uses stamina) |
| C (or Ctrl) | Crouch. Quiet, fits through vents, crosses pressure plates safely |
| E | Interact / hide / leave hiding spot |
| F | Flashlight (uses battery; he can see the beam) |
| Tab / I | Pockets (inventory with 3D inspection, use batteries) |
| J | Journal (documents, evidence, "what I know") |
| Esc / P | Pause |
| A / D (at a monitor) | Switch camera feeds |

> Tip: **Ctrl+W closes browser tabs.** Use **C** to crouch. The game asks for confirmation before the tab closes while you're playing.

## Publishing it online

The game is a static site, so you can upload the folder as it is:

- **GitHub Pages:** push the folder to a repository and enable Pages on the branch.
- **itch.io:** zip the folder contents (with `index.html` at the root) and upload it as an HTML game. Turning on the fullscreen button is recommended.
- **Netlify / Vercel / Cloudflare Pages:** drag and drop the folder. No build command is needed.

Saves are stored in the player's browser (`localStorage`) and kept separately for each domain.

## How the game fits together

| Chapter | Setting | Core mechanics |
|---|---|---|
| 1. The House | Bedroom → vent → whole house + cellar | Searching, stealth, hiding, padlock & deadbolt keys, date-code keypad, house cameras |
| 2. The Revelation | Floodlit courtyard | Cinematic reveal, read the plate order on camera 2, then step on the plates |
| 3. The Maze | 49×49 maze in four themed sections | Moving walls, booth lever, alarm plates, valve wheel, steam vents, circuit puzzle, market keycard, crawl-space shortcut, secret room |
| 4. The Facility | Halden Annex, underground | Security checkpoint, breaker board logic puzzle (max 3 circuits), lab, archive tape via vent, Mara decision |
| 5. The Final Escape | The Core | Three fuses across three rooms, final confrontation, the chair, the broadcast console, the lit door |

**Endings**

- **A, Freedom:** power the service lift with 3 fuses and open the hatch. You need Mara's crank from the Orchard nook, or Mara herself if you freed her.
- **B, The Wrong Exit:** walk through the lit door he offers.
- **C, The Final Experiment:** sit in the chair, or press "Begin Stage 5".
- **D, The Truth:** collect all 5 pieces of evidence plus the Session 401 tape, then broadcast from the core console.
- **E, Captured:** get caught too many times. The limit is 6 on Lenient, 4 on Watched and 2 on Studied.

Finishing any ending from A to D unlocks **Chapters** on the main menu.

## Project structure

```
index.html            DOM shell: HUD, panels, menus (styled by css/style.css)
server.js             zero-dependency static server
vendor/three/         three.js r187 (MIT)
src/
  main.js             entry point + WebGL check
  core/
    Game.js           orchestrator: modes, main loop, sessions, checkpoints, captures, noise bus
    Engine.js         renderer, scene, camera, quality presets
    Input.js          keyboard/mouse, pointer lock, edge-triggered keys
    Settings.js       persisted settings
    SaveSystem.js     3 save slots + profile (endings, unlocks)
    EventBus.js, util.js
  audio/
    AudioEngine.js    procedural Web Audio: footsteps per surface, doors, ambience beds,
                      tension/chase music, alarms, positional + occluded sound
    Voice.js          speech-synthesis voices + subtitle track
  world/
    Level.js          tile-grid level: geometry (instanced walls, merged floors), zones,
                      lights, colliders, line of sight, A* pathfinding, flood-fill reachability,
                      static-mesh batching, triggers
    Entities.js       entity factories: doors/gates, items, containers, hiding spots, notes,
                      cameras, monitors, keypads, levers, sockets, plates, movers, traps, steam…
    Props.js          procedural furniture/props/kidnapper/item models
    Textures.js       canvas-painted PBR-ish surface textures
  player/Player.js    movement, crouch/sprint/stamina, collision, footsteps → noise, flashlight, hiding
  ai/Kidnapper.js     state machine: patrol, investigate, search, chase, monitor cameras,
                      set traps, repair cameras, guard, scripted, capture; vision + hearing
  systems/
    Director.js       adaptive "brain": remembers hiding habits, routes, camera tampering,
                      noise; biases searches & patrols, places traps, paces commentary
    Surveillance.js   camera detection, sweeps, glitches, turning toward you, disable/repair,
                      backup cameras, power, live feeds (incl. feed-only silhouettes)
    Interaction.js    ray-picking of interactables
    Inventory.js, Dialogue.js
  levels/             one file per chapter (map + zones + entities + script)
  story/              Items.js, Documents.js (all notes/evidence/tapes), Lines.js (his dialogue)
  ui/
    UI.js             menus, HUD, inventory + 3D inspect, journal, reader, keypad,
                      circuit puzzle, breaker board, choices, settings
    Endings.js        five in-engine ending cinematics + credits
```

### The adaptive AI, briefly

- **Senses:** a vision cone with line of sight, affected by lighting, crouching, movement and the flashlight, and checked against a grid. Hearing works through a noise bus: footsteps scale with surface and gait, and doors, searching, keypads, traps and alarms all make noise. Walls muffle sound. Awareness builds up over time instead of triggering instantly, and the eye icon on the HUD shows it.
- **Learning:** the Director keeps a record that is saved with your game. It tracks how often you hide in each spot and each kind of spot, which routes you use, which shortcuts you take, how many cameras you break, how much noise you make and how often he spots you. Searches are weighted toward your habits. Your busiest routes get patrols and tripwire traps. Breaking a camera brings a backup camera online and sends him to repair it. Lingering in one area draws him toward it.
- **Fairness:** everything he learns is capped by difficulty. Traps can be seen, and you can cross them safely by crouching. He gives audio cues (heavy footsteps, a breath before he checks a hiding spot). There are grace periods after he spawns or after a reload. Every time the maze shifts, a flood-fill check runs first so that no objective ever becomes unreachable.

### Adding content

A level is a function returning a definition object, as in `src/levels/house.js`:

- `map`: ASCII rows (`#` wall, `.` floor, `=` crawl vent, other characters looked up in `legend`)
- `zones`: rectangles with floor, wall and ceiling materials, a footstep surface, darkness and lights
- `entities`: `{ t: 'container' | 'hide' | 'door' | 'camera' | … , at: [x, z], … }`
- `patrol`, `links`, `spawns`, `triggers` (with optional `checkpoint`)
- `script`: `onLoad`, `update`, `actions` (named callbacks entities can invoke) and `onCameraAlert`

Register the level in `src/levels/LevelManager.js`.

### Debug mode

Open `http://localhost:8080/?debug` to get `window.game` in the console and play without pointer lock. Add `&autostart=3` to jump straight into a chapter. Some useful calls:

```js
game.startChapter(4, 3, 'normal')   // chapter, slot, difficulty
game.endings.play('D')
game.director.mem                  // what he has learned about you
```

## Credits & licences

- All game code, story, dialogue and level design are original to this project.
- Every texture is painted procedurally in code, and every sound effect and piece of music is synthesised with the Web Audio API. The voices use the browser's built-in speech synthesis. The project includes no third-party art or audio.
- three.js is © three.js authors, under the MIT licence (`vendor/three/LICENSE`).
