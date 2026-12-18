# Road Rash — Classic Browser Edition

A faithful browser remake of the legendary DOS/Genesis motorcycle combat racing game **Road Rash**, built with TypeScript, HTML5 Canvas (2.5D pseudo-3D engine), procedural pixel-art assets, and a Web Audio API retro sound engine.

## Features

- **Authentic 2.5D Pseudo-3D Road Engine**: Sweeping curves, blind hills, crest jumps ("BIG AIR!"), seamless periodic parallax skies/horizons, and zero-seam textured asphalt with double-yellow center dividers and curbing.
- **5 Classic Stages**:
  1. **Pacific Coast** (Level 1 • Classic) — sunlit ocean cliffs, California palms, sweeping coastal bends.
  2. **Sierra Nevada** (Level 2 • Alpine) — snow-capped peaks, evergreens, boulders, steep passes.
  3. **Redwood Forest** (Level 3 • Technical) — misty emerald canopy, towering sequoias, relentless technical S-curves.
  4. **Napa Valley** (Level 4 • High Speed) — golden-hour sunset vineyards, cypress avenues, blind crests, heavy traffic.
  5. **Desert Highway** (Level 5 • Extreme) — Mojave red-rock mesas, saguaro badlands, 180 MPH straights, and 4 cop patrols.
- **Career Mode, Bike Shop & Nitro Boost**:
  - Earn prize money for finishing races + `$100` knockdown bonuses; watch out for **Bike Repair Bills** (when wrecked) and **Police Bail Fines** (when busted).
  - Buy and equip **5 Superbikes** in the **Bike Shop** (*Shuriken 400*, *Panda 600*, *Banzai 750*, *Diablo 1000*, *Wild Thing 2000*) with distinct paint schemes, top speeds up to 184 MPH, handling, armor, and **Nitro Boost** charges.
  - Automatic `localStorage` career save (cash, owned/equipped bikes, stage qualification stars, personal best ranks & times).
- **Full Road Rash Combat, Traffic & Police**:
  - Smart left/right directional **Punch** and **Heavy Kick** (boot rivals into oncoming traffic!).
  - Knock down or counter armed rivals to **steal their Club or Chain**.
  - Wipeout tumble + animated **run-back-to-bike** recovery, oncoming/same-lane traffic cars, and flashing **Police bikes** with **BUSTED!** arrests.
- **Classic Cockpit Dashboard HUD**:
  - Working **Left & Right Rearview Mirrors** reflecting trailing rivals, traffic, and police.
  - Analog **Speedometer (MPH)**, **RPM Tachometer** with 5 gears, **Rider Stamina**, **Bike Integrity**, Nitro indicator, and live **Rival Condition** bar.
- **Procedural Web Audio Synthesizer**: RPM-mapped 5-gear engine, Nitro ignition, combat impacts, crash SFX, distance-modulated police siren, countdown/purchase tones, and a toggleable 90s synth-rock groove.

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
- **Nitro Boost:** `Shift` or `N` *(on Nitro-equipped bikes)*
- **Bike Shop:** `B` *(from Title or Results screen)*
- **Pause / Menu:** `P` or `Esc`
- **Quick Restart:** `R`
- **Mute Audio:** `M`
