# Game Coding Standards — Flappy Kiro

## Architecture

### Module Structure

- Use ES modules (`export`/`import`) with one responsibility per file.
- Keep a centralized `CONFIG` object in `src/config.js` for all tunable constants.
- Never hardcode physics values, timing, or visual parameters in logic modules — always reference CONFIG.
- Modules should be pure functions where possible (input → output, no hidden state).

### State Management

- Use a single `GameState` plain object as the source of truth.
- Mutate state in place for performance (avoid object spread/cloning in hot paths).
- State factory functions (`createInitialState`, `resetGameState`) handle initialization.
- Preserve visual-only state (clouds) across resets for continuity.

### Finite State Machine

- Game phases: `start`, `playing`, `paused`, `gameOver`.
- Transitions are explicit — use a switch statement in the game loop, not implicit flags.
- Input dispatch depends on current phase via a `getPhase()` callback pattern.

## Game Loop

### requestAnimationFrame Pattern

```javascript
function gameLoop(now) {
  const dtMs = Math.min(now - lastTime, CONFIG.physics.deltaTimeCap);
  const dt = dtMs / 1000; // seconds
  lastTime = now;

  update(dt, now);
  render(ctx, state, now, dt);
  requestAnimationFrame(gameLoop);
}
```

- Always cap delta-time (250ms) to prevent state corruption on tab-switch.
- Pass `dt` in seconds to all update functions.
- Separate update and render phases clearly.

### Frame Timing

- Target 60 FPS but design for variable frame rates.
- All movement uses `velocity * dt` — never per-frame constants.
- Physics values in CONFIG are stored in px/s (or px/s²), converted at runtime via dt multiplication.

## Entity Patterns

### Plain Object Entities

Use lightweight plain objects, not classes, for game entities:

```javascript
// Good — minimal allocation, easy to pool
{ x: number, y: number, vy: number, rotation: number }

// Avoid — unnecessary overhead for simple data
class Ghosty { constructor() { ... } }
```

### Derived Geometry

Compute collision rectangles and circles from entity position + CONFIG constants rather than storing redundant geometry:

```javascript
// Derive on demand — single source of truth
export function getCollisionCircle(ghosty) {
  return {
    cx: ghosty.x + CONFIG.ghosty.spriteSize / 2,
    cy: ghosty.y + CONFIG.ghosty.spriteSize / 2,
    r: CONFIG.ghosty.hitboxRadius,
  };
}
```

### Entity Lifecycle

- Spawn: create object with initial values, push to array.
- Update: mutate in place each frame.
- Remove: filter expired entities from array (or use pool release).

## Memory Management

### Object Pooling

For frequently created/destroyed entities (particles, score indicators), use fixed-size pools:

- Pre-allocate at startup.
- Acquire from pool on spawn, release back on expiry.
- Zero allocations during steady-state gameplay.
- Pool sizes defined in `CONFIG.optimization`.

### Array Filtering

When removing expired entities, prefer `Array.filter()` for clarity in non-critical paths. For hot paths with many entities, use in-place splice or swap-and-pop.

### Avoid Per-Frame Allocations

- Don't create new objects inside update loops (use module-level temporaries if needed).
- Reuse arrays where possible (e.g., `state.pipes = updatePipes(state.pipes, ...)` returns the same filtered array).

## Canvas Rendering

### Layer Order

Render back-to-front in this exact order:
1. Background fill + texture
2. Background clouds
3. Midground clouds
4. Pipes (body batch, then cap batch)
5. Foreground clouds
6. Particles
7. Ghosty sprite
8. Ground bar
9. Score indicators
10. HUD text
11. State overlays

### Batching Draw Calls

Group entities by visual style to minimize canvas state changes:

```javascript
// Good — set fillStyle once, draw all pipe bodies
ctx.fillStyle = CONFIG.pipes.bodyColor;
for (const pipe of pipes) {
  ctx.fillRect(...);
}

// Then caps
ctx.fillStyle = CONFIG.pipes.capColor;
for (const pipe of pipes) {
  ctx.fillRect(...);
}
```

### Off-Screen Canvases

Pre-render static or rarely-changing elements to off-screen canvases:
- Background noise texture (rendered once at startup).
- Ground bar (static rectangle).
- Pipe cap shapes (if complex).

Draw them via `ctx.drawImage(offscreenCanvas, x, y)` each frame.

### Integer Coordinates

Round all draw positions to integers to avoid sub-pixel anti-aliasing overhead:

```javascript
ctx.fillRect(Math.round(x), Math.round(y), w, h);
```

### Conditional Rendering

Skip drawing entities that are fully off-screen:

```javascript
if (pipe.x + CONFIG.pipes.bodyWidth < 0) continue; // already removed by update
if (cloud.x + cloud.width < 0) continue;
```

## Collision Detection

### Circle-vs-Rectangle (Primary Algorithm)

Use the closest-point-on-rect approach for all collision checks:

```javascript
function circleRectOverlap(circle, rect) {
  const closestX = Math.max(rect.left, Math.min(circle.cx, rect.right));
  const closestY = Math.max(rect.top, Math.min(circle.cy, rect.bottom));
  const dx = circle.cx - closestX;
  const dy = circle.cy - closestY;
  return (dx * dx + dy * dy) <= (circle.r * circle.r);
}
```

- Avoid `Math.sqrt` — compare squared distances.
- Test against all relevant rectangles (body + caps for each pipe).

### Hitbox Design

- Use a circle inscribed within the sprite bounding box (smaller than visual size).
- This provides "fair" collision — near-misses feel like passes.
- Hitbox parameters live in CONFIG, not hardcoded.

### Invincibility Suppression

- Check invincibility flag before any collision logic (early return).
- Invincibility is time-based, tracked via elapsed milliseconds.

## Animation

### State-Based Animation

Track animation state separately from game state:

```javascript
const animation = {
  state: 'idle' | 'flap' | 'death',
  frame: number,
  elapsed: number, // ms
};
```

- Advance frames based on elapsed time, not frame count.
- Return to idle after flap animation completes.
- Death animation stays on last frame.

### Sprite Transforms

Apply transforms in this order:
1. `ctx.translate` to sprite center
2. `ctx.rotate` for tumble/tilt
3. `ctx.globalAlpha` for flash effects
4. Draw sprite centered at origin
5. Apply tint overlay via `globalCompositeOperation: 'multiply'`

## Audio

### Web Audio API Patterns

- Create `AudioContext` on first user gesture (autoplay policy).
- Use separate `GainNode` chains for music vs SFX.
- Synthesize short sounds (chimes, arpeggios) via `OscillatorNode`.
- Load .wav files via `fetch` + `decodeAudioData` with synthesis fallback on failure.
- All audio functions are no-ops in silent mode (graceful degradation).

## Testing

### Property-Based Testing

- Use fast-check for all correctness properties.
- Minimum 100 iterations per property.
- Test pure logic functions (physics, collision math, scoring) — not rendering.
- Properties validate universal invariants, not specific examples.

### Test Organization

- One test file per source module: `tests/{module}.test.js`.
- Integration tests in `tests/integration.test.js` with jsdom environment.
- Tests import directly from `../src/{module}.js`.

## Naming Conventions

- Files: `kebab-case.js` for multi-word, `lowercase.js` for single-word.
- Functions: `camelCase` — verb-first (`applyGravity`, `checkCollisions`, `renderPipes`).
- Constants: `UPPER_SNAKE_CASE` for module-level constants, nested objects use `camelCase` keys.
- Config sections: `camelCase` object keys grouped by domain (`physics`, `ghosty`, `pipes`).
- State fields: `camelCase` matching their domain (`ghosty.variantProgress`, `screenShake.elapsed`).
