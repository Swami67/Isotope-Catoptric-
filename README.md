# Cyclotron Catoptric

A single-screen 2D HTML5 Canvas & JavaScript tilt-driven optical puzzle game set inside cyclotron containment rings.

## Gameplay

- **Core Mechanic**: Tilt parabolic catoptric reflectors to concentrate sunbeams onto solar receivers while alternating the chamber between **High-Friction (HI-μ)** and **Zero-Friction (0-μ)** states before decaying isotope particle trails saturate and block the beam routes.
- **Level 1 — Controlled Tutorial**: Master basic catoptric alignment onto **Receiver α** during the initial 12-second grace window before decaying particle trails begin cycling.
- **Level 2 — Split-Lane Cyclotron**: Dual-target challenge across north and south split lanes with containment baffles, mobile ring carriages, and tighter 58-second trail saturation timing.

## Controls

- `Click` / `Tab` / `1-4`: Select catoptric rig
- `Drag` / `A` `D` / `←` `→` / `Scroll`: Tilt parabolic reflector dish
- `W` `S` / `↑` `↓` / `Right-Drag` / `Shift+Drag`: Slide mobile rig along containment ring (Zero-Friction mode)
- `Space`: Toggle **High-Friction** vs **Zero-Friction**
- `R`: Instant restart
- `H`: Operator manual
- `M`: Mute/unmute audio

## Running Locally

```bash
python server.py 8152
```

Then open `http://127.0.0.1:8152` in your browser.

## Tests

```bash
python tests/verify_assets.py
node --test tests/physics.test.mjs
```
