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

| Chapter | Setting | What happens |
|---|---|---|
| 1. The House | A furnished house with boarded windows | Get out through the vent, find the cellar key and the front-door code. He's outside the whole time. He walks the gravel, passes the windows, rings the phone, and kills the lights when a camera sees you. |
| 2. Outside | Floodlit yard | He's waiting for you when you step out. He says his line, the lights cut, and he's gone. From then on he hunts you while you solve the plate puzzle (the order is visible on camera 2). |
| 3. The Yard | 49×49 maze in four sections | Moving walls, booth lever, alarm plates, valve wheel, steam vents, circuit puzzle, market keycard, crawl-space shortcut, secret room |
| 4. Halden | The old research facility | Checkpoint, breaker board (max 3 switches), lab, archive tape, the Mara decision |
| 5. The Core | The bottom | Three fuses, final confrontation, the chair, the broadcast console, the lit door |

If he catches you, he uses the knife. Each difficulty gives you a set number of catches: 6 on Easy, 4 on Normal, 2 on Hard.

**Endings**

- **A, Out:** power the lift with 3 fuses and open the hatch. You need Mara's crank, or Mara herself if you freed her.
- **B, Home:** walk through the lit door.
- **C, The Chair:** sit in the chair, or start the chair program at the console.
- **D, On Air:** collect all 5 pieces of evidence and the tape, then broadcast them from the console.
- **E, Caught:** he catches you too many times.

## Project structure

```
index.html            DOM shell: HUD, panels, menus (styled by css/style.css)
server.js             zero-dependency static server
vendor/three/         three.js r187 (MIT)
src/
  main.js             entry point + WebGL check
  core/
    Game.js           orchestrator: modes, main loop, sessions, checkpoints, captures, noise bus
    Engine.js         renderer, scene, camera, quality presets, post-processing (bloom, colour grade, grain)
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
    Props.js          procedural furniture, set dressing and item models
    Figure.js         the kidnapper: jointed rig, coat/apron/sack mask/knife, poses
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
    KnifeScene.js     the capture sequence
    Inventory.js, Dialogue.js
  levels/             one file per chapter (map + zones + entities + script)
  story/              Items.js, Documents.js (all notes/evidence/tapes), Lines.js (his dialogue)
  ui/
    UI.js             menus, HUD, inventory + 3D inspect, journal, reader, keypad,
                      circuit puzzle, breaker board, choices, settings
    Endings.js        five in-engine ending cinematics + credits
    MenuScene.js      live 3D title-screen background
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

## Credits and licences

- All game code, story, dialogue and level design are original to this project.
- Every texture is painted procedurally in code, and every sound effect and piece of music is synthesised with the Web Audio API. The voices use the browser's built-in speech synthesis. The project includes no third-party art or audio.
- three.js is © three.js authors, under the MIT licence (`vendor/three/LICENSE`).
- The fonts (Oswald, Crimson Pro, Caveat and Courier Prime) load from Google Fonts under the SIL Open Font Licence. Without an internet connection, the game falls back to system fonts.
