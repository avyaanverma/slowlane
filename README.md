# Slowlane

> **Slow down and take the scenic route.**  
> A chill, dependency-free **WebGL 2** driving game across three endless procedural landscapes — Mediterranean cliffs at golden hour, misty Pacific Northwest pines, and Arizona desert mesas at blue hour — paired with synthesized nature soundscapes.
>
> **Play Live:** [slowlane-omega.vercel.app](https://slowlane-omega.vercel.app)

[**v0.2.1**](CHANGELOG.md) · The title menu targets 60 FPS as it follows your selected vehicle through a 42-second loop across all three landscapes. Your chosen starting route stays the same.

---

## Gameplay

### Coin Run — Golden Trails & Obstacle Dodging
Weave along procedural coin trails down winding coastal and mountain highways while steering clear of road barriers, cargo crates, timber stacks, and fallen rocks. Every five consecutive coin pickups boost your multiplier up to **`×5`**. Colliding with any obstacle ends the ride and displays your run breakdown, while your **Best Score** and per-route records persist automatically in `localStorage`.

![Chase View Coin Run on Amalfi Coast](assets/screenshots/chase-gameplay.png)

<table>
  <tr>
    <td width="50%">
      <img src="assets/screenshots/cockpit-view.png" alt="First-Person Cockpit View in Cascade Pines" />
      <p align="center"><b>First-Person Cockpit View</b> — Working analog gauges, steering wheel & rearview mirror in Cascade Pines</p>
    </td>
    <td width="50%">
      <img src="assets/screenshots/ride-over.png" alt="Ride Over Score Summary" />
      <p align="center"><b>Ride Over & Best Score</b> — Instant collision summary with persistent <code>localStorage</code> high scores</p>
    </td>
  </tr>
</table>

---

## Three Scenic Landscapes

<table>
  <tr>
    <td width="33%">
      <img src="assets/covers/coast.png" alt="Amalfi Coast — Golden Hour" />
      <p align="center"><b>Amalfi Coast</b><br/><sub>Italy · Golden hour</sub></p>
    </td>
    <td width="33%">
      <img src="assets/covers/pines.png" alt="Cascade Pines — Morning Mist" />
      <p align="center"><b>Cascade Pines</b><br/><sub>Pacific Northwest · Morning mist</sub></p>
    </td>
    <td width="33%">
      <img src="assets/covers/mesa.png" alt="Copper Mesa — Blue Hour" />
      <p align="center"><b>Copper Mesa</b><br/><sub>Arizona · Blue hour</sub></p>
    </td>
  </tr>
</table>

---

## Highlights

- **Two Modes for Every Mood**
  - **Coin Run**: Follow the gold line, build `×1`–`×5` pickup streaks, watch the live GPS radar for upcoming hazards, and chase your saved `localStorage` Best Score.
  - **Free Drive**: Clear open road with zero obstacles, timers, or pressure — toggle **Cruise Control (`C`)** and **Auto-Steering (`H`)** for a completely hands-free ambient trip.
- **10 Procedural 3D Vehicles**: Seven classic cars (*Cinder GT*, *Midnight 440*, *Slipstream R*, *Limewire RS*, *Rosso Spider*, *Dustline 1600*, *Goldleaf 302*) and three motorcycles (*Crimson Velo*, *Juniper 650*, *Mesa Trail*) in an interactive rotatable 3D garage.
- **3 Camera Perspectives**: Switch on the fly (`V`) between **Chase**, **Cockpit** (with animated steering wheel and dashboard dials), and **Top-down**.
- **4 Generative Nature Soundtracks**: Real-time Web Audio API synthesis blending ambient chords with ocean surf (*Salt & Sun*), woodland birds (*Pine Chorus*), nocturnal rain (*Rain Glass*), or alpine wind (*High Country*).
- **Zero Dependencies, Zero Build Step**: Pure HTML5, CSS3, vanilla JavaScript, custom WebGL 2 shaders, and Web Audio synthesis.

---

## Controls

Supports **Keyboard**, **On-screen Touch Controls**, and **Gamepad** out of the box.

| Key | Action |
| :--- | :--- |
| `W` / `↑` | Build throttle (automatic 6-speed transmission) |
| `S` / `↓` | Brake, then reverse |
| `A` `D` / `←` `→` | Steer left / right |
| `Space` | Brake to a stop (`Space + W` revs in neutral while parked) |
| `C` | Toggle cruise control (`27 km/h`) |
| `H` | Toggle road-following auto-steering |
| `V` | Switch camera (**Chase** / **Cockpit** / **Top-down**) |
| `R` | Return cleanly to lane from road shoulder |
| `M` | Open ambient soundtrack selector |
| `P` / `Esc` | Pause or resume ride |

---

## Project Structure

```text
slowlane/
├── index.html                 # Application entry point & custom SVG title emblem
├── vercel.json                # Static hosting configuration for Vercel
├── styles/
│   └── main.css               # Responsive UI, HUD scoreboard, garage & dialog styling
├── src/
│   ├── main.js                # Game loop, UI state, camera controller & localStorage records
│   ├── audio/
│   │   └── soundscape.js      # Procedural Web Audio nature ambience & engine synthesis
│   ├── engine/
│   │   ├── renderer.js        # Custom WebGL 2 renderer, directional shadows & sky dome
│   │   └── world.js           # Procedural road splines, elevation grades & biome props
│   ├── vehicles/
│   │   ├── cars.js            # 7 procedural 3D classic car geometries
│   │   ├── bikes.js           # 3 procedural 3D motorcycle & rider geometries
│   │   ├── cockpit.js         # 2D canvas first-person interior, wheel & analog gauges
│   │   └── motion.js          # Powertrain, automatic shifting, steering & shoulder drag
│   └── gameplay/
│       ├── challenge.js       # Coin Run trail generation, streak multipliers & crash checks
│       ├── props.js           # 3D meshes for coins, barriers, crates, rocks & timber
│       └── navigation.js      # Live 2D GPS minimap & approaching hazard radar
└── assets/
    ├── covers/                # Landscape thumbnails and fallback art (coast, pines, mesa)
    └── screenshots/           # In-game WebGL 2 gameplay captures
```

---

## Run Locally

Because Slowlane uses zero external dependencies or bundlers, you can open `index.html` directly in any WebGL 2–capable browser, or serve the root folder locally:

```bash
git clone https://github.com/avyaanverma/slowlane.git
cd slowlane
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
