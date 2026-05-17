# Design Document: Flappy Kiro

## Overview

Flappy Kiro is a single-file (or minimal-file) browser game built with vanilla HTML5 Canvas and JavaScript. No frameworks, bundlers, or server-side components are required — the game runs from a static file server or directly from the filesystem.

The architecture centers on a **centralized configuration object** (`CONFIG`) that exposes every tunable constant in one place, making it trivial to adjust gameplay feel without touching implementation logic. A classic game-loop pattern drives rendering and physics via `requestAnimationFrame`, with delta-time normalization ensuring consistent behavior across frame rates.

**Key Design Decisions:**
- **Single HTML entry point** (`index.html`) with ES module scripts — keeps deployment simple.
- **Centralized `CONFIG` object** — all physics, timing, visual, and audio constants live in one module (`config.js`).
- **Finite state machine** — explicit states (`start`, `playing`, `paused`, `gameOver`) govern transitions and input handling.
- **Entity-system style** — lightweight plain objects for Ghosty, Pipes, Clouds, Particles, and Score Indicators, updated each frame by dedicated subsystem functions.
- **No external dependencies** — pure Canvas 2D API, Web Audio API for sound, `localStorage` for persistence.

## Architecture

The game follows a **game loop architecture** with a finite state machine controlling transitions between game states.

```mermaid
stateDiagram-v2
    [*] --> Start
    Start --> Playing : Player input (space/click/tap)
    Playing --> Paused : Escape/P key
    Paused --> Playing : Escape/P key
    Playing --> GameOver : Collision detected
    GameOver --> Playing : Input after cooldown
```

### High-Level Module Structure

```mermaid
graph TD
    A[index.html] --> B[main.js]
    B --> C[config.js]
    B --> D[state.js]
    B --> E[input.js]
    B --> F[physics.js]
    B --> G[pipes.js]
    B --> H[collision.js]
    B --> I[renderer.js]
    B --> J[audio.js]
    B --> K[particles.js]
    B --> L[milestone.js]
    B --> M[clouds.js]
    B --> N[scoring.js]

    C --> F
    C --> G
    C --> H
    C --> K
    C --> L
    C --> M
    C --> I
    C --> J
    C --> N
```

### Game Loop Flow

```mermaid
flowchart TD
    A[requestAnimationFrame callback — target 60 FPS] --> B[Calculate delta-time, cap at 250ms]
    B --> C{Game State?}
    C -->|Start| D[Scroll clouds, render menu]
    C -->|Playing| E[Apply physics to Ghosty]
    E --> F[Update pipes: scroll, spawn, remove via pool]
    F --> G[Check collisions — circle vs rectangles]
    G -->|No collision| H[Update scoring]
    G -->|Collision| I[Trigger collision response → GameOver]
    H --> J[Check milestones]
    J --> K[Update particles & clouds via pools]
    K --> L[Render frame in batched layer order]
    C -->|Paused| M[Render frozen scene + pause overlay]
    C -->|GameOver| N[Render game over screen]
    L --> A
    D --> A
    M --> A
    N --> A
```

## Components and Interfaces

### CONFIG Object (`config.js`)

The centralized configuration module. **All** numeric constants, timing values, and visual parameters are defined here. Changing gameplay feel requires editing only this file.

```javascript
export const CONFIG = {
  // ─── Canvas ───────────────────────────────────────────────
  canvas: {
    width: 400,
    height: 600,
  },

  // ─── Physics ──────────────────────────────────────────────
  physics: {
    gravity: 0.5,              // px/frame² (normalized by dt)
    flapVelocity: -8,          // px/frame (upward)
    terminalVelocityDown: 10,  // px/frame max downward
    terminalVelocityUp: -10,   // px/frame max upward
    deltaTimeCap: 250,         // ms — prevents state corruption on tab switch
  },

  // ─── Ghosty ───────────────────────────────────────────────
  ghosty: {
    startXFraction: 0.25,      // fraction of canvas width for starting X
    spriteSize: 40,            // max bounding box px (width & height)
    hitboxInset: 4,            // px inset on each side for collision circle
    // Circle collision: center = sprite center, radius = spriteSize/2 - hitboxInset
    // Effective radius = 40/2 - 4 = 16px
    collisionRadius: 16,       // px — inscribed circle radius for collision
    invincibilityDuration: 500, // ms after game start
  },

  // ─── Pipes ────────────────────────────────────────────────
  pipes: {
    gapHeight: 120,            // px vertical gap between top and bottom
    horizontalSpacing: 220,    // px between consecutive pipe pairs
    minEdgeDistance: 60,       // px minimum from top/ground for gap center
    baseSpeed: 2,              // px/frame at score 0
    speedIncrement: 0.2,       // px/frame increase per 10 points
    maxSpeed: 5,               // px/frame cap
    bodyWidth: 52,             // px width of pipe body
    capHeight: 20,             // px height of pipe cap
    capOverhang: 4,            // px overhang beyond body on each side
    bodyColor: '#4CAF50',
    capColor: '#388E3C',
  },

  // ─── Collision Response ───────────────────────────────────
  collision: {
    screenShakeAmplitude: 5,   // px max offset
    screenShakeDuration: 300,  // ms
    flashDuration: 500,        // ms total flash effect
    flashInterval: 80,         // ms between opacity toggles
    tumbleSpeed: 5,            // degrees per frame
  },

  // ─── Optimization ────────────────────────────────────────
  optimization: {
    targetFPS: 60,             // target frame rate
    pipePoolSize: 8,           // pre-allocated pipe objects in pool
    particlePoolSize: 30,      // pre-allocated particle objects in pool
    scoreIndicatorPoolSize: 5, // pre-allocated score indicator objects
  },

  // ─── Scoring ──────────────────────────────────────────────
  scoring: {
    indicatorDriftY: 30,       // px upward drift for "+1" text
    indicatorDuration: 600,    // ms fade-out
    indicatorFontSize: 18,     // px
  },

  // ─── Milestone ────────────────────────────────────────────
  milestone: {
    interval: 100,             // points between celebrations
    transitionDuration: 500,   // ms for character variant blend
    backgroundTones: [
      '#87CEEB',  // default light blue
      '#FFD700',  // gold
      '#FF6B6B',  // coral
      '#A78BFA',  // purple
      '#34D399',  // emerald
      '#F472B6',  // pink
    ],
    variantTints: [
      null,        // default (no tint)
      '#FFD700',   // gold tint
      '#FF6B6B',   // coral tint
      '#A78BFA',   // purple tint
      '#34D399',   // emerald tint
      '#F472B6',   // pink tint
    ],
  },

  // ─── Game Over ────────────────────────────────────────────
  gameOver: {
    inputCooldown: 500,        // ms before restart input accepted
  },

  // ─── Audio ────────────────────────────────────────────────
  audio: {
    bgMusicVolume: 0.25,       // 0-1 (max 30% per requirement)
    sfxVolume: 0.6,            // 0-1
    jumpSrc: 'assets/jump.wav',
    gameOverSrc: 'assets/game_over.wav',
  },

  // ─── Particles ────────────────────────────────────────────
  particles: {
    emitInterval: 3,           // frames between emissions
    lifetime: 400,             // ms
    initialOpacity: 0.8,
    minRadius: 2,
    maxRadius: 4,
    driftY: 1,                 // px/frame downward drift
  },

  // ─── Clouds ───────────────────────────────────────────────
  clouds: {
    layers: {
      foreground: {
        count: 2,              // minimum visible per layer
        widthMin: 80, widthMax: 120,
        opacityMin: 0.6, opacityMax: 0.8,
        speed: 1.5,            // px/frame
      },
      midground: {
        count: 2,
        widthMin: 50, widthMax: 80,
        opacityMin: 0.4, opacityMax: 0.6,
        speed: 1.0,
      },
      background: {
        count: 2,
        widthMin: 30, widthMax: 50,
        opacityMin: 0.2, opacityMax: 0.4,
        speed: 0.5,
      },
    },
    heightFraction: 0.66,      // upper portion of canvas for placement
    cornerRadius: 8,           // px for rounded rect
    initialCount: { min: 3, max: 6 }, // total clouds at startup
  },

  // ─── Ground ───────────────────────────────────────────────
  ground: {
    height: 30,                // px
    color: '#1a1a2e',
  },

  // ─── Rendering ────────────────────────────────────────────
  render: {
    backgroundTextureDensity: 200, // number of noise lines
    backgroundTextureOpacity: 0.05,
  },
};
```

### State Machine

| From | Event | To |
|------|-------|----|
| `start` | Space / Click / Tap | `playing` |
| `playing` | Escape / P | `paused` |
| `playing` | Collision detected | `gameOver` |
| `paused` | Escape / P | `playing` |
| `gameOver` | Any input (after cooldown) | `playing` (full reset) |

### Module Responsibilities

| Module | Responsibility |
|--------|---------------|
| `config.js` | Exports the `CONFIG` object — all tunable parameters |
| `main.js` | Entry point, game loop orchestration, state machine transitions |
| `state.js` | Game state creation, reset/initialization functions |
| `input.js` | Keyboard, mouse, and touch event binding and dispatch |
| `physics.js` | Gravity, velocity capping, position updates, delta-time normalization |
| `pipes.js` | Pipe spawning, scrolling, removal, speed calculation |
| `collision.js` | Circle-vs-rectangle collision detection, collision circle computation, ground/ceiling boundary checks |
| `renderer.js` | Canvas drawing: background, pipes, ghosty, UI overlays, layer ordering |
| `audio.js` | Sound loading, playback, Web Audio API synthesis, background music |
| `particles.js` | Particle trail emission, fade, removal |
| `milestone.js` | 100-point detection, color cycling, character variant transitions |
| `clouds.js` | Parallax cloud layer management, scrolling, recycling |
| `scoring.js` | Score detection, high score persistence, score display formatting |

### Key Function Interfaces

```javascript
// physics.js
export function applyGravity(ghosty, dt)       // adds gravity * dt to vy
export function applyFlap(ghosty)              // sets vy to flapVelocity
export function clampVelocity(ghosty)          // caps vy within terminal bounds
export function updatePosition(ghosty, dt)     // y += vy * dt
export function clampToCanvas(ghosty)          // prevents going above top edge (circle-aware)

// pipes.js
export function calculateSpeed(score)          // returns current pipe speed
export function shouldSpawnPipe(pipes)          // checks spacing from right edge
export function spawnPipe()                    // creates pipe with random gap
export function updatePipes(pipes, speed, dt)  // scrolls and removes off-screen
export function getTopRect(pipe)               // returns top segment Rect
export function getBottomRect(pipe)            // returns bottom segment Rect
export function getTopCapRect(pipe)            // returns top cap Rect
export function getBottomCapRect(pipe)         // returns bottom cap Rect

// collision.js
export function getCollisionCircle(ghosty)     // returns { cx, cy, r } — inscribed circle
export function circleRectOverlap(circle, rect) // returns boolean — circle-vs-AABB test
export function checkPipeCollisions(ghosty, pipes) // returns boolean — circle vs all pipe rects
export function checkGroundCollision(ghosty)    // returns boolean — circle bottom >= ground top
export function checkCeilingCollision(ghosty)   // returns boolean — circle top <= 0
export function checkCollisions(ghosty, pipes)  // returns boolean — all collision checks combined

// scoring.js
export function checkScoring(ghosty, pipes)    // increments score, marks pipes
export function formatScoreDisplay(score, hi)  // returns formatted string
export function loadHighScore()                // reads from localStorage
export function saveHighScore(score)           // writes to localStorage
export function parseHighScore(raw)            // validates stored value

// milestone.js
export function checkMilestone(score, state)   // detects threshold crossing
export function getMilestoneColor(index)       // returns bg color (wrapping)
export function getVariantTint(index)          // returns tint color (wrapping)
export function updateVariantTransition(state, dt) // advances blend progress

// clouds.js
export function createCloud(layer)             // generates cloud with layer props
export function updateClouds(clouds, dt)       // scrolls, recycles off-screen
export function ensureMinimumClouds(clouds)    // maintains min count per layer

// particles.js
export function emitParticle(ghosty)           // creates particle at ghosty pos
export function updateParticles(particles, dt) // fades, drifts, removes expired
export function getParticleOpacity(particle, now) // calculates current opacity
```

### Collision Detection Detail

```
Ghosty Collision Circle (inscribed within sprite bounding box):
  cx = ghosty.x + CONFIG.ghosty.spriteSize / 2
  cy = ghosty.y + CONFIG.ghosty.spriteSize / 2
  r  = CONFIG.ghosty.collisionRadius  // spriteSize/2 - hitboxInset = 16px

Pipe Top Segment (AABB):
  left   = pipe.x
  top    = 0
  right  = pipe.x + CONFIG.pipes.bodyWidth
  bottom = pipe.gapCenterY - CONFIG.pipes.gapHeight / 2

Pipe Bottom Segment (AABB):
  left   = pipe.x
  top    = pipe.gapCenterY + CONFIG.pipes.gapHeight / 2
  right  = pipe.x + CONFIG.pipes.bodyWidth
  bottom = CONFIG.canvas.height - CONFIG.ground.height

Pipe Cap (top, gap-facing) (AABB):
  left   = pipe.x - CONFIG.pipes.capOverhang
  top    = pipe.gapCenterY - CONFIG.pipes.gapHeight / 2 - CONFIG.pipes.capHeight
  right  = pipe.x + CONFIG.pipes.bodyWidth + CONFIG.pipes.capOverhang
  bottom = pipe.gapCenterY - CONFIG.pipes.gapHeight / 2

Pipe Cap (bottom, gap-facing) (AABB):
  left   = pipe.x - CONFIG.pipes.capOverhang
  top    = pipe.gapCenterY + CONFIG.pipes.gapHeight / 2
  right  = pipe.x + CONFIG.pipes.bodyWidth + CONFIG.pipes.capOverhang
  bottom = pipe.gapCenterY + CONFIG.pipes.gapHeight / 2 + CONFIG.pipes.capHeight

Ground Bar (AABB):
  left   = 0
  top    = CONFIG.canvas.height - CONFIG.ground.height
  right  = CONFIG.canvas.width
  bottom = CONFIG.canvas.height

Circle-vs-Rectangle Overlap Test:
  Given circle (cx, cy, r) and rectangle (left, top, right, bottom):
  1. Find closest point on rectangle to circle center:
     closestX = clamp(cx, left, right)
     closestY = clamp(cy, top, bottom)
  2. Compute squared distance from circle center to closest point:
     dx = cx - closestX
     dy = cy - closestY
     distSq = dx * dx + dy * dy
  3. Overlap = distSq <= r * r

Ground Collision:
  groundTop = CONFIG.canvas.height - CONFIG.ground.height
  collision = (cy + r) >= groundTop

Ceiling Collision (clamp, not game over):
  collision = (cy - r) <= 0
  When triggered: ghosty.y = r - CONFIG.ghosty.spriteSize / 2 (clamp to top)
                  ghosty.vy = 0
```

### Progressive Difficulty Formula

```
currentSpeed = min(
  CONFIG.pipes.baseSpeed + floor(score / 10) * CONFIG.pipes.speedIncrement,
  CONFIG.pipes.maxSpeed
)
```

### Rendering Layer Order (back to front)

1. Background fill + texture noise
2. Background Cloud_Layer elements
3. Midground Cloud_Layer elements
4. Pipe segments with Pipe_Caps
5. Foreground Cloud_Layer elements
6. Particle_Trail elements
7. Ghosty sprite (with variant tint + rotation)
8. Ground_Bar
9. Score_Indicator floating text
10. Score_Display HUD
11. State overlays (start menu, pause, game over)

## Optimization

### Target 60 FPS

The game loop targets a consistent 60 FPS using `requestAnimationFrame`. All rendering and update logic must complete within ~16.67ms per frame. If frame budget is exceeded, the delta-time normalization ensures gameplay remains correct even at lower frame rates.

### Efficient Sprite Batching

Draw calls are grouped by entity type to minimize canvas state changes:

1. **Background pass**: Fill + texture noise (single draw)
2. **Cloud pass (per layer)**: All background clouds → all midground clouds → all foreground clouds
3. **Pipe pass**: All pipe bodies drawn together, then all pipe caps together (same fill color per group)
4. **Particle pass**: All particles drawn in a single loop (same `globalAlpha` pattern)
5. **Ghosty pass**: Single sprite draw with current tint/rotation
6. **Ground pass**: Single rectangle fill
7. **UI pass**: Score indicators → score display → state overlays

**Pre-rendered off-screen canvases**: Static or rarely-changing elements are rendered once to off-screen canvases and then `drawImage`'d onto the main canvas each frame:
- Pipe cap shape (rendered once per cap color, reused for all caps)
- Ground bar (static, rendered once)
- Background texture noise (rendered once at startup)

### Memory Management with Object Pooling

Instead of creating and garbage-collecting objects each frame, the game uses fixed-size object pools:

```javascript
// Pool pattern
class ObjectPool {
  constructor(factory, initialSize) {
    this.pool = Array.from({ length: initialSize }, factory);
    this.active = [];
  }
  acquire() {
    const obj = this.pool.pop() || this.factory();
    this.active.push(obj);
    return obj;
  }
  release(obj) {
    const idx = this.active.indexOf(obj);
    if (idx !== -1) this.active.splice(idx, 1);
    this.reset(obj);
    this.pool.push(obj);
  }
}
```

**Pooled entities:**

| Entity | Pool Size | Lifecycle |
|--------|-----------|-----------|
| Pipes | 8 | Acquired when spawning from right edge; released when scrolled off left edge |
| Particles | 30 | Acquired on emission (every 3 frames); released when lifetime expires |
| Score Indicators | 5 | Acquired on score increment; released when fade-out completes |

**Benefits:**
- Zero allocations during steady-state gameplay
- No GC pauses that could cause frame drops
- Predictable memory footprint

### Rendering Optimizations

- **Avoid redundant state changes**: Batch `fillStyle`, `globalAlpha`, and `font` changes. Set once per group, not per entity.
- **Integer coordinates**: Round all draw positions to integers to avoid sub-pixel anti-aliasing overhead.
- **Clip region**: Only clear/redraw the visible canvas area (no off-screen rendering waste).
- **Conditional rendering**: Skip drawing entities that are fully off-screen (pipes far to the left, particles that have drifted out of bounds).

## Data Models

### GameState Object

```javascript
{
  phase: 'start' | 'playing' | 'paused' | 'gameOver',
  score: number,
  highScore: number,
  ghosty: {
    x: number,
    y: number,
    vy: number,              // vertical velocity (px/frame, normalized by dt)
    rotation: number,        // degrees, for tumble animation
    opacity: number,         // 0-1, for flash effect
    variantIndex: number,    // current character variant index
    variantProgress: number, // 0-1 transition blend progress
    prevVariantIndex: number // outgoing variant during transition
  },
  pipes: Pipe[],
  clouds: Cloud[],
  particles: Particle[],
  scoreIndicators: ScoreIndicator[],
  screenShake: {
    active: boolean,
    amplitude: number,
    elapsed: number,
    duration: number
  },
  invincible: boolean,
  invincibleElapsed: number,
  milestoneIndex: number,
  gameOverElapsed: number,   // ms since entering game over state
  frameCount: number         // for particle emission timing
}
```

### Pipe

```javascript
{ x: number, gapCenterY: number, scored: boolean }
```

Top/bottom segment and cap rectangles are derived from `x`, `gapCenterY`, and CONFIG constants.

### Cloud

```javascript
{ x: number, y: number, width: number, height: number, opacity: number, layer: string, speed: number }
```

### Particle

```javascript
{ x: number, y: number, radius: number, createdAt: number }
```

Opacity is computed from `(now - createdAt)` relative to `CONFIG.particles.lifetime`.

### ScoreIndicator

```javascript
{ x: number, y: number, createdAt: number }
```

Opacity and y-offset computed from elapsed time relative to CONFIG scoring constants.

### Persisted Data (localStorage)

| Key | Type | Description |
|-----|------|-------------|
| `flappyKiro_highScore` | `string` (parseable as non-negative integer) | Player's all-time high score |

### State Reset on Restart

When transitioning from `gameOver` → `playing`:
- `score` → 0
- `ghosty` → default position, zero velocity, default variant (index 0), no transition
- `pipes` → empty array
- `particles` → empty array
- `scoreIndicators` → empty array
- `milestoneIndex` → 0
- `screenShake.active` → false
- `invincible` → true, `invincibleElapsed` → 0
- `frameCount` → 0
- Clouds are preserved for visual continuity

### Audio Assets

| Asset | Source | Usage |
|-------|--------|-------|
| Jump/Flap SFX | `assets/jump.wav` | Played on each flap input |
| Game Over SFX | `assets/game_over.wav` | Played on collision |
| Score SFX | Web Audio API (short beep) | Played on score increment |
| Background Music | Web Audio API (simple retro loop) | Looping during gameplay at ≤30% volume |
| Milestone SFX | Web Audio API (ascending arpeggio) | Played at 100-point milestones |



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Velocity clamping invariant

*For any* vertical velocity value applied to Ghosty, after the clamping function is applied, the resulting velocity SHALL be within the range [TERMINAL_VELOCITY_UP, TERMINAL_VELOCITY_DOWN] (i.e., between -10 and 10 pixels per frame).

**Validates: Requirements 2.3, 2.4**

### Property 2: Momentum conservation with additive gravity

*For any* initial vertical velocity and any sequence of delta-time values (without player input), the final velocity SHALL equal the initial velocity plus the sum of (GRAVITY × dt) for each frame, prior to clamping.

**Validates: Requirements 2.1, 2.5**

### Property 3: Position update proportional to delta-time

*For any* Ghosty with a given vertical velocity and any positive delta-time value, the change in vertical position SHALL equal velocity × dt (prior to boundary clamping).

**Validates: Requirements 2.6**

### Property 4: Jump resets velocity

*For any* current vertical velocity value, when a jump action is applied, Ghosty's vertical velocity SHALL be set to exactly JUMP_VELOCITY (-8), regardless of the prior velocity.

**Validates: Requirements 2.2**

### Property 5: Pipe gap center within valid bounds

*For any* generated pipe pair, the vertical center of the gap SHALL be within the range [PIPE_GAP_MARGIN, CANVAS_HEIGHT - GROUND_HEIGHT - PIPE_GAP_MARGIN] (i.e., at least 60 pixels from the top and at least 60 pixels above the ground bar).

**Validates: Requirements 3.2, 3.3**

### Property 6: Pipe speed formula correctness

*For any* non-negative score value, the calculated pipe speed SHALL equal min(PIPE_SPEED_BASE + floor(score / 10) × PIPE_SPEED_INCREMENT, PIPE_SPEED_MAX), and SHALL never exceed PIPE_SPEED_MAX (5 pixels per frame).

**Validates: Requirements 3.5**

### Property 7: Pipe scrolling proportional to speed and delta-time

*For any* pipe at position x, with a given speed and positive delta-time dt, after one update the pipe's new x position SHALL equal x - (speed × dt).

**Validates: Requirements 3.6**

### Property 8: Off-screen pipe removal

*For any* set of pipes after an update step, no pipe with (x + PIPE_WIDTH) < 0 SHALL remain in the active pipe list.

**Validates: Requirements 3.7**

### Property 9: Collision circle computation

*For any* Ghosty position (x, y) with sprite size S and hitbox inset I, the computed collision circle SHALL have center (x + S/2, y + S/2) and radius (S/2 - I). For the default CONFIG values (S=40, I=4), the circle center is at (x+20, y+20) with radius 16.

**Validates: Requirements 4.1**

### Property 10: Circle-vs-rectangle collision detection correctness

*For any* circle defined by (cx, cy, r) and any axis-aligned rectangle defined by (left, top, right, bottom), the collision detection function SHALL return true if and only if the squared distance from (cx, cy) to the nearest point on the rectangle is less than or equal to r². The nearest point is computed as (clamp(cx, left, right), clamp(cy, top, bottom)).

**Validates: Requirements 4.2, 4.3**

### Property 11: Invincibility suppresses collision

*For any* elapsed time since entering active state, if elapsed < INVINCIBILITY_DURATION then collision detection SHALL report no collision regardless of actual overlap; if elapsed >= INVINCIBILITY_DURATION then collision detection SHALL operate normally.

**Validates: Requirements 4.9**

### Property 12: Scoring exactly once per pipe

*For any* pipe pair, the scoring system SHALL increment the score exactly once when Ghosty's leading edge passes the pipe's trailing edge, and SHALL not increment again for the same pipe regardless of how many subsequent frames are evaluated.

**Validates: Requirements 5.1, 5.4**

### Property 13: Score display format

*For any* non-negative integer values of current score and high score, the score display string SHALL equal "Score: {current_score} | High: {high_score}".

**Validates: Requirements 5.2**

### Property 14: High score persistence logic

*For any* pair of (currentScore, storedHighScore), the system SHALL persist currentScore as the new high score if and only if currentScore > storedHighScore.

**Validates: Requirements 6.2**

### Property 15: High score parsing from storage

*For any* value retrieved from localStorage (including null, undefined, non-numeric strings, negative numbers, and floating point numbers), the parsed high score SHALL be a non-negative integer: valid non-negative integers are returned as-is, all other values default to zero.

**Validates: Requirements 6.3**

### Property 16: Milestone detection at multiples of 100

*For any* score value, the milestone system SHALL trigger a celebration event if and only if the score is a positive multiple of 100 AND that specific threshold has not been previously triggered in the current game session.

**Validates: Requirements 7.1**

### Property 17: Milestone and variant cycle wrapping

*For any* milestone index n, the background color SHALL be MILESTONE_COLORS[n % MILESTONE_COLORS.length] and the character variant SHALL be VARIANT_TINTS[n % VARIANT_TINTS.length].

**Validates: Requirements 7.4, 14.5**

### Property 18: Restart delay enforcement

*For any* elapsed time since entering the game over state, player input SHALL be accepted (triggering restart) if and only if elapsed >= RESTART_DELAY (500ms).

**Validates: Requirements 8.5, 8.6**

### Property 19: Pause freezes all game state

*For any* game state in the Pause_State, after processing an update tick with any positive delta-time, all physics values (ghosty position, velocity), pipe positions, cloud positions, particle states, and score SHALL remain unchanged.

**Validates: Requirements 9.2**

### Property 20: Particle opacity linear decay

*For any* particle with elapsed time t (where 0 ≤ t ≤ PARTICLE_FADE_DURATION), its opacity SHALL equal PARTICLE_INITIAL_OPACITY × (1 - t / PARTICLE_FADE_DURATION), and for t > PARTICLE_FADE_DURATION the particle SHALL be removed.

**Validates: Requirements 10.5**

### Property 21: Screen shake linear decay

*For any* elapsed time t during an active screen shake (where 0 ≤ t ≤ SCREEN_SHAKE_DURATION), the maximum offset magnitude SHALL be ≤ SCREEN_SHAKE_AMPLITUDE × (1 - t / SCREEN_SHAKE_DURATION).

**Validates: Requirements 10.7**

### Property 22: Aspect-ratio-preserving sprite scaling

*For any* source image with dimensions (srcW, srcH), the scaled dimensions SHALL fit within (GHOSTY_SIZE × GHOSTY_SIZE) pixels AND the ratio scaledW/scaledH SHALL equal srcW/srcH (within floating point tolerance).

**Validates: Requirements 11.1**

### Property 23: Delta-time capping

*For any* raw delta-time value in milliseconds, the effective delta-time used by the game loop SHALL equal min(rawDt, DELTA_TIME_CAP).

**Validates: Requirements 12.3**

### Property 24: Cloud layer properties match specification

*For any* cloud element, its width, opacity, and speed SHALL match the ranges defined for its assigned layer: foreground (width 80-120, opacity 0.6-0.8, speed 1.5), midground (width 50-80, opacity 0.4-0.6, speed 1.0), or background (width 30-50, opacity 0.2-0.4, speed 0.5).

**Validates: Requirements 13.2, 13.3, 13.4**

### Property 25: Cloud respawn position constraints

*For any* cloud that has scrolled off the left edge of the canvas, after respawning its x position SHALL be at or beyond the right edge of the canvas, and its y position SHALL be within the upper two-thirds of the playable area (y ≤ (CANVAS_HEIGHT - GROUND_HEIGHT) × 2/3).

**Validates: Requirements 13.5**

### Property 26: Cloud minimum count per layer

*For any* game state after a cloud update step, each Cloud_Layer (foreground, midground, background) SHALL contain at least 2 visible cloud elements.

**Validates: Requirements 13.7**

### Property 27: Character variant transition interpolation

*For any* elapsed time t during a character variant transition (where 0 ≤ t ≤ VARIANT_TRANSITION_DURATION), the blend factor SHALL equal t / VARIANT_TRANSITION_DURATION clamped to [0, 1], producing a linear interpolation between the outgoing and incoming variant tints.

**Validates: Requirements 14.4**

### Property 28: Ground collision via circle boundary

*For any* Ghosty position where the collision circle's lowest point (cy + r) is greater than or equal to the Ground_Bar's top edge (CANVAS_HEIGHT - GROUND_HEIGHT), the ground collision check SHALL return true. For positions where (cy + r) < ground top, it SHALL return false.

**Validates: Requirements 4.5**

### Property 29: Ceiling clamp via circle boundary

*For any* Ghosty position where the collision circle's highest point (cy - r) is less than or equal to 0, the system SHALL clamp Ghosty's y position such that (cy - r) = 0 and set vertical velocity to zero. The circle SHALL never extend above the canvas top edge.

**Validates: Requirements 2.7**

## Error Handling

| Scenario | Handling Strategy |
|----------|-------------------|
| Ghosty sprite fails to load | Render a colored rectangle fallback (e.g., 34×34 white rounded rect) at the starting position. Set a `spriteLoaded = false` flag and use fallback rendering path. |
| Audio file fails to load | Catch the load error silently. Set the corresponding audio reference to null. All play calls check for null before invoking `.play()`. Game continues without sound. |
| localStorage unavailable | Wrap all localStorage access in try/catch. On failure, default high score to 0 and skip persistence. Game remains fully playable. |
| localStorage contains invalid data | Parse with `parseInt()`, validate result is a finite non-negative integer. Default to 0 on any invalid value. |
| Delta-time spike (tab backgrounded) | Cap effective dt to DELTA_TIME_CAP (250ms). This prevents pipes teleporting or Ghosty falling through the ground. |
| Browser doesn't support ES modules | The game requires a modern browser with ES module support. No polyfill is provided — a `<noscript>` message informs the user. |
| Canvas context unavailable | Check for `canvas.getContext('2d')` at startup. If null, display an error message in the page body and abort initialization. |
| Audio autoplay blocked by browser | Background music start is wrapped in a user-gesture handler. The first click/keypress that starts the game also triggers music playback via the user interaction context. |

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests cover specific scenarios, edge cases, and integration points:

- **Initialization**: Canvas dimensions, initial Ghosty position, initial score display format
- **State transitions**: Start → Active, Active → Paused, Paused → Active, Active → GameOver, GameOver → Active
- **Rendering**: Layer order verification, fallback sprite rendering, pause overlay
- **Audio**: Sound triggers on correct events, volume levels, music pause/resume
- **Edge cases**: Sprite load failure, localStorage unavailable, invalid stored values, top-edge clamping

### Property-Based Tests

Property-based tests verify universal correctness properties using generated inputs. Each property test runs a minimum of 100 iterations with randomized inputs.

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript property-based testing library)

**Configuration**:
- Minimum 100 iterations per property (`numRuns: 100`)
- Each test tagged with: `Feature: flappy-kiro, Property {N}: {title}`

**Properties to implement** (referencing the Correctness Properties section above):
1. Velocity clamping invariant
2. Momentum conservation with additive gravity
3. Position update proportional to delta-time
4. Jump resets velocity
5. Pipe gap center within valid bounds
6. Pipe speed formula correctness
7. Pipe scrolling proportional to speed and delta-time
8. Off-screen pipe removal
9. Collision circle computation
10. Circle-vs-rectangle collision detection correctness
11. Invincibility suppresses collision
12. Scoring exactly once per pipe
13. Score display format
14. High score persistence logic
15. High score parsing from storage
16. Milestone detection at multiples of 100
17. Milestone and variant cycle wrapping
18. Restart delay enforcement
19. Pause freezes all game state
20. Particle opacity linear decay
21. Screen shake linear decay
22. Aspect-ratio-preserving sprite scaling
23. Delta-time capping
24. Cloud layer properties match specification
25. Cloud respawn position constraints
26. Cloud minimum count per layer
27. Character variant transition interpolation
28. Ground collision via circle boundary
29. Ceiling clamp via circle boundary

### Integration Tests

Integration tests verify end-to-end flows with concrete scenarios:

- Full game loop: start → play → score → game over → restart cycle
- High score persistence across simulated page reloads
- Milestone celebration triggers at score 100, 200, etc.
- Progressive difficulty: verify speed increases as score grows
- Pause/unpause preserves exact game state

### Test Runner

- **Framework**: Vitest (fast, ES module native, works without heavy config)
- **Execution**: `vitest --run` for single execution (no watch mode)
- **Environment**: jsdom for Canvas/DOM mocking in unit tests
- **Property testing**: fast-check integrated with Vitest's `test()` blocks

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Physics step correctness

*For any* initial vertical velocity and any positive delta-time, applying one physics step SHALL produce a new velocity equal to `initialVy + gravity * dt` (capped at terminal velocities) and a new position equal to `oldY + newVy * dt`. Gravity is applied additively without resetting velocity (momentum conservation).

**Validates: Requirements 2.1, 2.5, 2.6**

### Property 2: Flap sets velocity absolutely

*For any* current vertical velocity, when a flap action is triggered, Ghosty's vertical velocity SHALL be set to exactly `CONFIG.physics.flapVelocity` (not added to current velocity).

**Validates: Requirements 2.2**

### Property 3: Velocity is always capped within terminal bounds

*For any* sequence of physics steps and flap actions, Ghosty's vertical velocity SHALL never exceed `CONFIG.physics.terminalVelocityDown` in the downward direction and SHALL never go below `CONFIG.physics.terminalVelocityUp` in the upward direction.

**Validates: Requirements 2.3, 2.4**

### Property 4: Pipe gap placement is within valid bounds

*For any* generated pipe pair, the gap center Y coordinate SHALL be at least `CONFIG.pipes.minEdgeDistance` pixels from the top of the canvas AND at least `CONFIG.pipes.minEdgeDistance` pixels above the Ground_Bar, and the gap height SHALL always equal `CONFIG.pipes.gapHeight`.

**Validates: Requirements 3.2, 3.3**

### Property 5: Progressive speed formula

*For any* non-negative integer score, the calculated pipe speed SHALL equal `min(CONFIG.pipes.baseSpeed + floor(score / 10) * CONFIG.pipes.speedIncrement, CONFIG.pipes.maxSpeed)` and SHALL never exceed `CONFIG.pipes.maxSpeed`.

**Validates: Requirements 3.5**

### Property 6: Pipe scrolling and removal

*For any* pipe and positive delta-time, the pipe's x position SHALL decrease by `currentSpeed * dt`. After any update, no pipe SHALL exist with `x + bodyWidth < 0` (off-screen pipes are removed).

**Validates: Requirements 3.6, 3.7**

### Property 7: Circle-vs-rectangle overlap detection correctness

*For any* circle (cx, cy, r) and axis-aligned rectangle (left, top, right, bottom), the overlap function SHALL return true if and only if the squared distance from (cx, cy) to the point (clamp(cx, left, right), clamp(cy, top, bottom)) is less than or equal to r².

**Validates: Requirements 4.2, 4.3**

### Property 8: Collision circle and pipe rectangle computation

*For any* Ghosty position, the collision circle SHALL have center at (ghosty.x + CONFIG.ghosty.spriteSize/2, ghosty.y + CONFIG.ghosty.spriteSize/2) and radius `CONFIG.ghosty.collisionRadius`. *For any* pipe with a given `gapCenterY`, the cap rectangles SHALL extend `CONFIG.pipes.capOverhang` pixels beyond the pipe body width on each side and have height `CONFIG.pipes.capHeight`, positioned at the gap-facing end of each segment.

**Validates: Requirements 4.1, 4.4**

### Property 9: Invincibility suppresses collision

*For any* Ghosty position that overlaps a pipe or ground during the invincibility window (elapsed time < `CONFIG.ghosty.invincibilityDuration` after game start), the collision system SHALL report no collision.

**Validates: Requirements 4.9**

### Property 10: Scoring correctness and idempotence

*For any* pipe pair, the score SHALL increment by exactly 1 when Ghosty's leading edge first passes the pipe's trailing edge (`ghosty.x > pipe.x + CONFIG.pipes.bodyWidth`). Once a pipe is marked as scored, subsequent scoring checks SHALL NOT increment the score again for that pipe.

**Validates: Requirements 5.1, 5.4**

### Property 11: Score display format

*For any* non-negative integers `score` and `highScore`, the score display string SHALL equal `"Score: {score} | High: {highScore}"`.

**Validates: Requirements 5.2**

### Property 12: High score update logic

*For any* pair of non-negative integers (currentScore, storedHighScore), the high score SHALL update to currentScore if and only if `currentScore > storedHighScore`. Otherwise the stored value SHALL remain unchanged.

**Validates: Requirements 6.2**

### Property 13: High score parsing from storage

*For any* string value retrieved from localStorage (including null, undefined, empty string, non-numeric strings, negative numbers, and floating point numbers), the parsed high score SHALL be the integer value if the string represents a valid non-negative integer, and SHALL be 0 otherwise.

**Validates: Requirements 6.3**

### Property 14: Milestone trigger and cycling

*For any* score that is a positive multiple of `CONFIG.milestone.interval` reached for the first time, the milestone system SHALL advance the milestone index by 1. The effective color/variant index SHALL always equal `milestoneIndex % CONFIG.milestone.backgroundTones.length`, wrapping back to 0 after exhausting all tones.

**Validates: Requirements 7.1, 7.4, 14.5**

### Property 15: Game over input cooldown

*For any* elapsed time since entering the game over state, player input SHALL be accepted (triggering restart) if and only if `elapsed >= CONFIG.gameOver.inputCooldown`. Input arriving before the cooldown SHALL be ignored.

**Validates: Requirements 8.5, 8.6**

### Property 16: Pause freezes all state

*For any* game world in the PAUSED state, running an update tick with any positive delta-time SHALL produce a world where all entity positions, velocities, timers, and scores are identical to the pre-update state.

**Validates: Requirements 9.2**

### Property 17: Particle lifecycle

*For any* particle, its opacity at elapsed time `t` after creation SHALL equal `CONFIG.particles.initialOpacity * max(0, 1 - t / CONFIG.particles.lifetime)`. Each particle's radius SHALL be within `[CONFIG.particles.minRadius, CONFIG.particles.maxRadius]`.

**Validates: Requirements 10.5, 10.6**

### Property 18: Screen shake decay

*For any* elapsed time `t` within the screen shake duration, the effective shake amplitude SHALL equal `CONFIG.collision.screenShakeAmplitude * max(0, 1 - t / CONFIG.collision.screenShakeDuration)`, decaying linearly to zero.

**Validates: Requirements 10.7**

### Property 19: Delta-time capping

*For any* raw elapsed time between frames (including very large values from tab backgrounding), the effective delta-time used for all calculations SHALL equal `min(rawDt, CONFIG.physics.deltaTimeCap)`.

**Validates: Requirements 12.3**

### Property 20: Cloud layer properties invariant

*For any* cloud assigned to a layer, its width, opacity, and speed SHALL be within the ranges defined for that layer in CONFIG. Specifically: foreground clouds have width in [80,120], opacity in [0.6,0.8], speed 1.5; midground clouds have width in [50,80], opacity in [0.4,0.6], speed 1.0; background clouds have width in [30,50], opacity in [0.2,0.4], speed 0.5.

**Validates: Requirements 13.2, 13.3, 13.4**

### Property 21: Cloud recycling positions

*For any* cloud that scrolls completely off the left edge of the canvas, it SHALL be repositioned with `x >= CONFIG.canvas.width` and a new y coordinate within `[0, CONFIG.canvas.height * CONFIG.clouds.heightFraction]`.

**Validates: Requirements 13.5**

### Property 22: Minimum cloud count per layer

*For any* game state during start or playing states, each cloud layer SHALL have at least the configured minimum count of clouds present (on-screen or approaching from the right).

**Validates: Requirements 13.7**

### Property 23: Character variant transition interpolation

*For any* elapsed time `t` during a character variant transition, the blend progress SHALL equal `min(1, t / CONFIG.milestone.transitionDuration)`, interpolating linearly between the outgoing and incoming variant tints.

**Validates: Requirements 14.2, 14.4**

### Property 24: Ground collision via circle boundary

*For any* Ghosty position where the collision circle's lowest point (`cy + r`) is greater than or equal to the Ground_Bar's top edge (`CONFIG.canvas.height - CONFIG.ground.height`), the ground collision check SHALL return true. For positions where `(cy + r) < groundTop`, it SHALL return false.

**Validates: Requirements 4.5**

### Property 25: Ceiling clamp via circle boundary

*For any* Ghosty position where the collision circle's highest point (`cy - r`) is less than or equal to 0, the system SHALL clamp Ghosty's y position such that `(cy - r) = 0` and set vertical velocity to zero. The circle SHALL never extend above the canvas top edge.

**Validates: Requirements 2.7**

## Error Handling

| Scenario | Handling Strategy |
|----------|-------------------|
| Ghosty sprite fails to load | Render a colored circle fallback within the 40×40 bounding box; gameplay proceeds normally |
| localStorage unavailable | Catch exception on access; default high score to 0; skip persistence writes silently |
| localStorage contains invalid high score | Parse with `parseInt`; if `NaN` or negative, default to 0 |
| Audio context blocked by browser autoplay policy | Attempt to resume AudioContext on first user interaction; if still blocked, continue without audio |
| Delta-time spike (tab backgrounded) | Cap dt at `CONFIG.physics.deltaTimeCap` (250ms) to prevent tunneling and state corruption |
| requestAnimationFrame unavailable | Fallback to `setTimeout` with ~16ms interval (unlikely in modern browsers) |
| Canvas 2D context unavailable | Display error message in page body; do not attempt to run game loop |
| Sound file fails to load | Log warning to console; skip playback for that sound; game continues without it |
| Web Audio API unavailable | Disable all audio; game runs silently |

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests cover specific scenarios, state transitions, edge cases, and rendering behavior:

- **State transitions**: START → PLAYING on input, PLAYING → PAUSED on Escape/P, PAUSED → PLAYING on Escape/P, PLAYING → GAME_OVER on collision, GAME_OVER → PLAYING on input after cooldown
- **Initialization**: Canvas size (400×600), Ghosty starting position (left third, vertically centered), initial score display format, cloud count in [3,6]
- **Rendering**: Layer order verification, sprite dimensions, pipe/ground colors match CONFIG
- **Audio**: Correct sounds triggered at correct events, volume ≤ 30% for background music
- **Edge cases**: Sprite load failure → fallback shape, localStorage unavailable → default 0, top-edge clamping (y=0, vy=0), input during game over cooldown ignored
- **Milestone**: At least 5 background tones defined, reset on restart

### Property-Based Tests

Property-based tests verify universal correctness properties using randomized inputs. The project will use **fast-check** (JavaScript PBT library) for property-based testing.

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with comment: `Feature: flappy-kiro, Property {N}: {title}`

**Properties to implement (25 total):**

| # | Property | Key Generators |
|---|----------|----------------|
| 1 | Physics step correctness | Random vy ∈ [-10,10], random dt ∈ (0,250] |
| 2 | Flap sets velocity absolutely | Random vy ∈ [-20,20] |
| 3 | Velocity capping | Random vy ∈ [-100,100] |
| 4 | Pipe gap placement bounds | Random gapCenterY generation |
| 5 | Progressive speed formula | Random score ∈ [0,10000] |
| 6 | Pipe scrolling and removal | Random pipe positions, speeds, dt |
| 7 | Circle-vs-rectangle overlap correctness | Random circles + random rectangles |
| 8 | Collision circle and pipe rect computation | Random ghosty/pipe positions |
| 9 | Invincibility suppresses collision | Random positions + elapsed times |
| 10 | Scoring correctness & idempotence | Random ghosty.x, pipe.x, scored flags |
| 11 | Score display format | Random score/highScore integers |
| 12 | High score update logic | Random score pairs |
| 13 | High score parsing | Random strings (valid/invalid) |
| 14 | Milestone trigger and cycling | Random scores, milestone indices |
| 15 | Game over input cooldown | Random elapsed times |
| 16 | Pause freezes state | Random game world snapshots |
| 17 | Particle lifecycle | Random particle ages, radii |
| 18 | Screen shake decay | Random elapsed times within duration |
| 19 | Delta-time capping | Random raw dt values ∈ [0,5000] |
| 20 | Cloud layer properties | Random clouds per layer |
| 21 | Cloud recycling positions | Random off-screen cloud positions |
| 22 | Minimum cloud count per layer | Random cloud arrays |
| 23 | Variant transition interpolation | Random elapsed times during transition |
| 24 | Ground collision via circle boundary | Random ghosty.y positions near ground |
| 25 | Ceiling clamp via circle boundary | Random ghosty.y positions near top edge |

### Integration Tests

- Full game loop runs without errors for 1000 simulated frames
- Game restart correctly resets all state (score, position, pipes, milestone)
- Milestone cycle completes full rotation and wraps correctly
- Progressive difficulty reaches max speed and stays capped
- Object pools correctly recycle pipes, particles, and score indicators without leaks
- Circle collision detects ground contact at correct Ghosty y-position
- Circle collision correctly passes through pipe gap center without false positives

### Test Tooling

| Tool | Purpose |
|------|---------|
| **fast-check** | Property-based testing library (100+ iterations per property) |
| **vitest** | Test runner (fast, ESM-native, minimal config) |
| **jsdom** | DOM/Canvas mocking for unit tests |

Tests run with: `vitest --run` (single execution, no watch mode).
