# Slowlane

A chill, ambient WebGL 2 driving game across three endless procedural landscapes — coastal cliffs at golden hour, misty Pacific Northwest pines, and Arizona desert mesas at blue hour.

## Features

- **Two Ways to Drive**
  - **Coin Run**: Weave along golden coin trails and dodge road barriers, cargo crates, timber stacks, and fallen rocks. Consecutive pickups build up to a `×5` score multiplier. Hitting an obstacle ends the ride and displays your final score, while your Best Score is saved locally in `localStorage`.
  - **Free Drive**: Clear open road with no obstacles, timers, or pressure — turn on Cruise Control (`C`) and Auto-Steering (`H`) for a completely hands-free scenic trip.
- **10 Vehicles**: Seven classic cars and three motorcycles, browseable in an interactive 3D garage.
- **3 Camera Views**: Chase, Cockpit (with working steering wheel and gauges), and Top-down (`V`).
- **4 Synthesized Nature Soundscapes**: Procedural Web Audio ambient music paired with ocean surf, woodland birds, steady rain, or alpine wind (`M`).
- **Zero Dependencies**: Pure HTML, CSS, JavaScript, WebGL 2, and Web Audio API — runs offline directly in any modern browser.

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Build throttle (automatic transmission) |
| `S` / `↓` | Brake, then reverse |
| `A` `D` / `←` `→` | Steer |
| `Space` | Brake to a stop (`Space + W` revs in neutral while parked) |
| `C` | Toggle cruise control (27 km/h) |
| `H` | Toggle auto-steering |
| `V` | Cycle Chase / Cockpit / Top-down camera |
| `R` | Return to road from shoulder |
| `M` | Choose ambient soundtrack |
| `P` / `Esc` | Pause / resume |

## Running Locally

Open `index.html` directly in Chrome or any WebGL 2–capable browser, or serve the folder with any static server:

```bash
python3 -m http.server 8080
```
