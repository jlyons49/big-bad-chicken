# 🐔 Big Bad Chicken 2.5D

> **Peck seeds. Smash barns. Swallow skyscrapers. Devour The Moon on your rise to Level 1,000,000!**

A **High-Craft 2.5D Illustrated Power-Fantasy Arcade** edition of *Big Bad Chicken* built with zero-dependency HTML5 Canvas and ES Modules.

---

## ✨ What's New in the 2.5D Edition

- **True 2.5D Extruded Architecture & Illustrated Craft**:
  - Bespoke cel-shaded vector sprites with crisp `#1e1b2e` ink outlines across 48 distinct targets in 7 escalating tiers.
  - Camera-relative 2.5D extruded structures (barns, silos, houses, water towers, grocery marts, glass office towers, stadiums, mega skyscrapers, cruise liners, alpine mountains, active volcanoes, launch rockets, satellites, and **The Moon**) with sun-cast shadows and airborne lift-off during suction.
  - Procedural painterly terrain textures with organic scalloped biome edges, concentric roads, animated ponds, drifting 2.5D parallax clouds, and ground decals.
- **Living, Reactive World**:
  - Hopping frogs & rabbits, scurrying mice & cats, grazing livestock, fleeing Rival AI Chickens, and live road traffic (sedans, flashing police cruisers, school buses, and semi-trucks).
  - **Solid Bump & Rattle Physics**: Ramming slightly oversized targets rattles them and shakes loose bonus snacks.
  - **Piñata Chain Reactions**: Devouring Barns, Houses, Grocery Marts, Apple Trees, Gold Piggy Banks, Volcanoes, and Satellites bursts out showers of prey and coins.
- **Power-Fantasy Arcade Loop**:
  - **Stamina-Powered Dash & Peck-Lunge** (`Space` / `Shift` / Mobile `⚡ DASH`) that boosts speed and suction without punishing hunger.
  - **Feast Frenzy Mode**: Fill the Frenzy bar to unleash `2x` score & coins, paused hunger drain, golden speed-lines, and giant `1.28x` eat reach!
  - **Corner Minimap Radar & Off-Screen Food Compass** pointing straight toward your optimal prey tier.
  - **Feastopedia & Fair Chicken Coop**: Unlock all 48 targets in the Feastopedia and collect 9 power-packed chicken breeds in the Chicken Coop.
  - **Cosmic Victory + Endless Mode**: Devour The Moon or reach Level 1,000,000 to win, or keep feasting in Endless Cosmic Mode.

---

## 🎮 Controls

- **Desktop**: `WASD` / `Arrow Keys` or **Hold & Drag Mouse** to steer • `Space` / `Shift` / **Right-Click** to Dash-Lunge • `Esc` / `P` to Pause • `M` to Mute
- **Mobile**: Drag anywhere to use the dynamic virtual joystick • Tap **⚡ DASH** to lunge & sprint

---

## 📁 Project Structure

```
big-bad-chicken/
├── index.html                  # Main 2.5D UI shell, HUD, Coop Shop, Feastopedia & Modals
├── assets/favicon.svg          # Illustrated chicken emblem
├── css/style.css               # Illustrated comic-arcade styling
├── js/
│   ├── main.js                 # Bootstrap entry point
│   ├── config/
│   │   ├── constants.js        # Biomes, 7 tiers (48 items), scale & level math
│   │   └── skins.js            # 9 unlockable chicken breeds
│   ├── world/
│   │   ├── spatialHash.js      # Dual-scale fine/coarse spatial hash
│   │   ├── entities.js         # Player, Props, Critters, Traffic, Decals & Particles
│   │   └── worldGen.js         # 104k x 104k world & cluster layout generator
│   ├── graphics/
│   │   ├── textures.js         # Procedural painterly biome tile patterns
│   │   ├── spriteCache.js      # Pre-rendered illustrated cartoon sprites
│   │   ├── extrusion.js        # 2.5D perspective building & landmark renderer
│   │   ├── chickenRenderer.js  # 3/4 expressive animated chicken & portrait renderer
│   │   └── renderer.js         # Multi-layer 2.5D pipeline & minimap radar
│   ├── audio/
│   │   └── soundEngine.js      # Web Audio procedural foley & Feast Frenzy BGM
│   ├── engine/
│   │   ├── input.js            # Keyboard, mouse & mobile touch joystick/dash
│   │   └── game.js             # Core simulation loop, physics & progression hooks
│   └── ui/
│       ├── progression.js      # localStorage save state, Coop & Feastopedia tracking
│       └── uiManager.js        # Live portraits, HUD, Feastopedia & summary modals
└── legacy/                     # Original v1 game preserved intact
```

---

## 🕹️ Classic v1 Archive

The original version of *Big Bad Chicken* is preserved untouched in [`legacy/`](legacy/index.html) and linked directly from the Main Menu.
