# Hermes Flight 🏛️⚡

A retro pixel-art browser game where you guide Hermes through tech obstacles. Built with vanilla HTML5 Canvas and ES modules — no frameworks, no build tools.

## Play

```bash
npx serve .
# Open http://localhost:3000
```

## Controls

| Key | Action |
|-----|--------|
| Space / Click / Tap | Flap (fly upward) |
| L / Shift | Fire laser (destroys next obstacle) |
| Escape / P | Pause / Unpause |
| Any key (game over) | Restart |

## Features

- **Hermes character** with winged helmet and sandals
- **Tech obstacles** — each one displays a different tech problem (API Error 500, DB Timeout, Memory Leak, etc.)
- **Laser ability** — destroy obstacles with a 20-second cooldown timer
- **Parallax clouds** — semi-transparent, 3 depth layers at different speeds
- **Progressive difficulty** — obstacles speed up as your score increases
- **Pixel art style** — scanlines, pixel borders, warning stripes
- **Score persistence** — high score saved to localStorage
- **Sound effects** — Web Audio API synthesis (flap, score, collision, milestone)
- **Background music** — chiptune loop
- **Pause functionality** — freeze/resume gameplay

## Architecture

```mermaid
graph TD
    A[index.html] --> B[src/main.js]
    B --> C[src/config.js]
    B --> D[src/state.js]
    B --> E[src/input.js]
    B --> F[src/physics.js]
    B --> G[src/pipes.js]
    B --> H[src/collision.js]
    B --> I[src/renderer.js]
    B --> J[src/audio.js]
    B --> K[src/particles.js]
    B --> L[src/milestone.js]
    B --> M[src/clouds.js]
    B --> N[src/scoring.js]
```

### Game State Machine

```mermaid
stateDiagram-v2
    [*] --> Start
    Start --> Playing : Space / Click / Tap
    Playing --> Paused : Escape / P
    Paused --> Playing : Escape / P
    Playing --> GameOver : Collision
    GameOver --> Playing : Any key (after 500ms)
```

### Game Loop Flow

```mermaid
flowchart TD
    A[requestAnimationFrame] --> B[Calculate dt, cap at 250ms]
    B --> C{Game Phase?}
    C -->|Start| D[Scroll clouds → Render menu]
    C -->|Playing| E[Physics: gravity + position]
    E --> F[Pipes: spawn, scroll, remove]
    F --> G[Collision check]
    G -->|Hit| H[Game Over: shake, sound, save score]
    G -->|Clear| I[Scoring: check passed pipes]
    I --> J[Laser: cooldown timer]
    J --> K[Particles + Clouds update]
    K --> L[Render all layers]
    C -->|Paused| M[Render frozen + overlay]
    C -->|GameOver| N[Update timers → Render game over]
    L --> A
    D --> A
    M --> A
    N --> A
```

### Rendering Layer Order

```mermaid
graph TB
    subgraph "Back to Front"
        L1[1. Background + texture]
        L2[2. Background clouds]
        L3[3. Midground clouds]
        L4[4. Tech obstacles]
        L5[5. Foreground clouds]
        L6[6. Particles]
        L7[7. Laser beam]
        L8[8. Hermes sprite]
        L9[9. Ground bar]
        L10[10. Score indicators]
        L11[11. HUD + Laser timer]
        L12[12. State overlays]
    end
    L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8 --> L9 --> L10 --> L11 --> L12
```

### Collision Detection

```mermaid
flowchart LR
    A[Hermes Circle] --> B{Invincible?}
    B -->|Yes| C[No collision]
    B -->|No| D{Ground check}
    D -->|cy + r >= 570| E[Game Over]
    D -->|Clear| F{Pipe check}
    F -->|Circle vs 4 AABBs per pipe| G[Game Over]
    F -->|Clear| H[Continue playing]
```

## Module Responsibilities

| Module | Purpose |
|--------|---------|
| `config.js` | All tunable constants (physics, visuals, timing) |
| `state.js` | Game state factory and reset |
| `input.js` | Keyboard, mouse, touch event dispatch |
| `physics.js` | Gravity, flap, velocity clamping, position |
| `pipes.js` | Obstacle spawning, scrolling, speed formula, collision rects |
| `collision.js` | Circle-vs-rectangle detection, ground/ceiling checks |
| `scoring.js` | Score detection, high score persistence (localStorage) |
| `milestone.js` | Point threshold detection, color cycling |
| `clouds.js` | Parallax cloud layers, recycling |
| `particles.js` | Trail particle emission, fade, removal |
| `audio.js` | Web Audio API synthesis, .wav loading, music loop |
| `renderer.js` | Canvas drawing pipeline, animations, UI overlays |
| `main.js` | Game loop orchestration, state machine, module wiring |

## Tech Stack

- **Runtime**: Vanilla JavaScript (ES modules)
- **Rendering**: HTML5 Canvas 2D API
- **Audio**: Web Audio API (synthesis + .wav playback)
- **Persistence**: localStorage
- **Testing**: Vitest + fast-check (property-based testing)
- **Server**: Any static file server (no build step)

## Testing

```bash
npm test
# Runs 91 property-based and integration tests
```

Tests cover: physics invariants, collision math, scoring logic, milestone cycling, cloud properties, particle lifecycle, game loop utilities, and full integration scenarios.

## Project Structure

```
├── index.html              # Entry point (400×600 canvas)
├── src/
│   ├── config.js           # Centralized CONFIG object
│   ├── state.js            # Game state factory/reset
│   ├── input.js            # Event handling
│   ├── physics.js          # Movement physics
│   ├── pipes.js            # Obstacle system
│   ├── collision.js        # Hit detection
│   ├── scoring.js          # Points + persistence
│   ├── milestone.js        # Level-up system
│   ├── clouds.js           # Parallax background
│   ├── particles.js        # Visual effects
│   ├── audio.js            # Sound system
│   ├── renderer.js         # Drawing pipeline
│   └── main.js             # Game loop + orchestration
├── assets/
│   ├── hermes.png          # Player character sprite
│   ├── jump.wav            # Flap sound effect
│   └── game_over.wav       # Collision sound effect
├── tests/                  # Vitest test suites
├── game-config.json        # Authoritative physics parameters
├── ghosty-sprites.md       # Character sprite specs
├── audio-assets.md         # Sound design specs
└── ui-mockups.md           # Interface layout specs
```

## Credits

Built by **Hermes Team** at Carvajal.
