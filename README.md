# FOCUS//BREAK — Enhanced Edition

Your attention is under attack. A polished, cozy-neon 3D browser game suite about digital distraction among students — upgraded with glassmorphic HUD, Bloom lighting, procedural audio/music, animated environments, radar, combos, and seamless cross-game navigation.

## Games Included
- **`index.html` — One Day (3D Bedroom Simulation):** Explore a glowing cyber-cozy student room from `07:00` to Midnight. Complete 10 daily tasks, answer live vibrating smartphone alerts, conquer the mixed-topic **Focus Blitz Quiz** with streaks, water your plant, switch 4 outfits, toggle **Lo-Fi Rain**, and unlock all **5 endings** (saved locally).
- **`city.html` — Distraction City (3-Level Neon Runner):** Sprint across a clearer neon cityscape with moving road lights, pulsing street lamps, drifting traffic, a spinning bedroom portal, a synthwave horizon, **Focus Radar minimap**, **Focus Shield Dome (`F`)**, **Combo Multipliers (`×1`–`×5`)**, notification creatures, particle bursts, screen shake, and optional **Synthwave pulse beat**.
- Walk through the glowing doorway in the bedroom to enter Distraction City; use the pink **BEDROOM** portal near the city start to return.

## Controls
- **Move:** `WASD` or `Arrow Keys` (hold `Shift` to jog/sprint)
- **Look / Camera:** Drag mouse/touch (`Scroll` to zoom in bedroom)
- **Interact / Study:** `E` (hold `E` at terminals in Distraction City)
- **Quick Choices / Quiz / Alerts:** `1`, `2`, `3`
- **Distraction City only:** `Space` jump, `F` Focus Shield
- **Audio & Pause:** `M` mute SFX, `P` / `Esc` pause or close menu
- **Mobile:** On-screen translucent touch controls automatically appear on touch devices.

## Run
Open `index.html` in Chrome, Edge, or Firefox to start the game. The city is reached from the bedroom door; opening `city.html` directly returns to `index.html`. You can also serve locally:
```bash
python3 -m http.server 8080
```
An internet connection loads Three.js (`r128`), post-processing bloom shaders, and Google Fonts (gracefully falls back to standard rendering/fonts if offline).

## Built With
HTML, CSS, Vanilla JavaScript, Three.js (`r128` + UnrealBloomPass), and the Web Audio API.
