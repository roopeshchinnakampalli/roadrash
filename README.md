# Road Rash — Classic Browser Edition

A faithful browser remake of the legendary DOS/Genesis motorcycle combat racing game **Road Rash**, built with TypeScript, HTML5 Canvas (2.5D pseudo-3D engine), procedural pixel-art assets, and a Web Audio API retro sound engine.

## Features (Milestone 1)

- **Authentic 2.5D Pseudo-3D Road Engine**: Sweeping curves, blind hills, crest jumps ("BIG AIR!"), seamless periodic parallax skies/mountains, and zero-seam textured asphalt with double-yellow center dividers and curbing.
- **2 Classic Stages**:
  - **Pacific Coast** (Highway 1, California) — sunlit ocean cliffs, California palms, billboards, sweeping coastal bends.
  - **Sierra Nevada** (Alpine Pass) — snow-capped Sierra peaks, pine forests, granite boulders, steeper hills, heavier traffic and police patrols.
- **Full Road Rash Combat & Weapons**:
  - Smart left/right directional **Punch** and **Heavy Kick** (boot rivals into oncoming traffic!).
  - Knock down or counter armed rivals to **steal their Club or Chain**.
  - Wipeout tumble + animated **run-back-to-bike** recovery.
- **Traffic & Police Pursuits**:
  - Oncoming left-lane traffic (headlights) and slower same-direction vehicles.
  - Flashing red/blue **Police bikes** (Officer O'Leary & crew) that pursue speeders and trigger **BUSTED!** if you wipe out near them.
- **Classic Cockpit Dashboard HUD**:
  - Working **Left & Right Rearview Mirrors** reflecting trailing rivals, traffic, and police.
  - Analog **Speedometer (MPH)**, **RPM Tachometer** with 5 gears, **Rider Stamina**, **Bike Integrity**, and live **Rival Condition** bar.
- **Procedural Web Audio Synthesizer**: RPM-mapped 5-gear engine, combat impacts, crash SFX, distance-modulated police siren, countdown tones, and a 90s synth-rock bassline loop.

## Getting Started

```bash
npm install
npm start
```

### Production Build

```bash
npm run build
```

## Controls

- **Throttle:** `↑` or `W`
- **Brake:** `↓`
- **Steer / Lean:** `←` / `→`
- **Punch / Swing Weapon:** `A`, `Z`, or `Space`
- **Heavy Kick:** `S` or `X`
- **Pause / Menu:** `P` or `Esc`
- **Quick Restart:** `R`
- **Mute Audio:** `M`
