# Game Mechanics — Flappy Kiro

Reference document for physics constants, movement algorithms, and collision detection patterns. All values are authoritative and sourced from `game-config.json` via `src/config.js`.

## Physics Constants

| Parameter | Value | Unit | CONFIG Path |
|-----------|-------|------|-------------|
| Gravity | 800 | px/s² | `physics.gravity` |
| Jump velocity | -300 | px/s | `physics.flapVelocity` |
| Terminal velocity (down) | 600 | px/s | `physics.terminalVelocityDown` |
| Terminal velocity (up) | -400 | px/s | `physics.terminalVelocityUp` |
| Delta-time cap | 250 | ms | `physics.deltaTimeCap` |
| Invincibility duration | 500 | ms | `ghosty.invincibilityDuration` |

## Movement Algorithms

### Gravity Application

Gravity is additive acceleration applied each frame:

```javascript
ghosty.vy += CONFIG.physics.gravity * dt; // dt in seconds
```

This produces natural parabolic arcs. Velocity accumulates over time — the longer since last flap, the faster the fall.

### Flap (Jump)

Flap is an absolute velocity set, not additive:

```javascript
ghosty.vy = CONFIG.physics.flapVelocity; // -300 px/s (upward)
```

This ensures consistent jump height regardless of current velocity. A flap at terminal downward speed produces the same arc as a flap while rising.

### Velocity Clamping

After gravity application, clamp velocity to terminal bounds:

```javascript
ghosty.vy = Math.max(CONFIG.physics.terminalVelocityUp,
             Math.min(ghosty.vy, CONFIG.physics.terminalVelocityDown));
```

This prevents uncontrollable speeds in either direction.

### Position Update

Position changes proportionally to velocity and elapsed time:

```javascript
ghosty.y += ghosty.vy * dt; // dt in seconds
```

### Ceiling Clamp

Uses the collision circle model (not sprite bounds):

```javascript
const circleTop = ghosty.y + spriteSize/2 - hitboxRadius;
if (circleTop <= 0) {
  ghosty.y = -(spriteSize/2 - hitboxRadius); // = -4 with default values
  ghosty.vy = 0;
}
```

Ceiling is a clamp (stops movement), not a game-over trigger.

## Pipe System

### Progressive Difficulty

Speed increases with score using a stepped formula:

```
currentSpeed = min(baseSpeed + floor(score / 10) * speedIncrement, maxSpeed)
```

| Parameter | Value | CONFIG Path |
|-----------|-------|-------------|
| Base speed | 120 px/s | `pipes.baseSpeed` |
| Speed increment | 15 px/s per 10 points | `pipes.speedIncrement` |
| Max speed | 250 px/s | `pipes.maxSpeed` |

### Pipe Spawning

- Spawn when rightmost pipe x < `canvas.width - horizontalSpacing` (350px).
- Gap center randomized within: `[minEdgeDistance, canvas.height - ground.height - minEdgeDistance]` → `[60, 510]`.
- Gap height: 140px (fixed).
- New pipes start at `x = canvas.width` (right edge).

### Pipe Scrolling

```javascript
pipe.x -= speed * dt; // speed in px/s, dt in seconds
```

Remove when `pipe.x + bodyWidth < 0` (fully off-screen left).

## Collision Detection

### Ghosty Collision Circle

The hitbox is a circle inscribed within the sprite, smaller than visual bounds for fair gameplay:

```
center: (ghosty.x + 16, ghosty.y + 16)  // sprite center (32×32)
radius: 12px                              // smaller than half-sprite (16px)
```

### Pipe Collision Rectangles

Each pipe generates 4 AABBs:

**Top segment:**
```
left: pipe.x, top: 0, right: pipe.x + 52, bottom: gapCenterY - 70
```

**Bottom segment:**
```
left: pipe.x, top: gapCenterY + 70, right: pipe.x + 52, bottom: 570
```

**Top cap (gap-facing):**
```
left: pipe.x - 4, top: gapCenterY - 70 - 20, right: pipe.x + 56, bottom: gapCenterY - 70
```

**Bottom cap (gap-facing):**
```
left: pipe.x - 4, top: gapCenterY + 70, right: pipe.x + 56, bottom: gapCenterY + 70 + 20
```

### Circle-vs-Rectangle Algorithm

Closest-point-on-rect approach (no square root needed):

```javascript
function circleRectOverlap(circle, rect) {
  const closestX = Math.max(rect.left, Math.min(circle.cx, rect.right));
  const closestY = Math.max(rect.top, Math.min(circle.cy, rect.bottom));
  const dx = circle.cx - closestX;
  const dy = circle.cy - closestY;
  return (dx * dx + dy * dy) <= (circle.r * circle.r);
}
```

### Ground Collision

```javascript
const groundTop = 570; // canvas.height - ground.height = 600 - 30
const collides = (circle.cy + circle.r) >= groundTop;
```

Ground collision triggers game over (unlike ceiling which is a clamp).

### Collision Check Order

1. Check invincibility flag — if true, return false immediately.
2. Check ground collision (cheapest test).
3. Check pipe collisions (iterate all visible pipes, test 4 rects each).

### Invincibility

- Active for 500ms after transitioning to playing state (start or restart).
- Tracked via `state.invincibleElapsed` accumulating `dtMs` each frame.
- Suppresses all collision detection when active.

## Scoring

### Score Detection

A pipe is "passed" when:

```javascript
ghosty.x > pipe.x + CONFIG.pipes.bodyWidth && !pipe.scored
```

Mark `pipe.scored = true` to prevent double-counting. Score increments by 1 per pipe.

### Milestone Detection

Triggers at every 100-point threshold (first time only):

```javascript
score > 0 && score % 100 === 0 && milestoneIndex < score / 100
```

## Screen Shake

Triggered on collision with linear decay:

```
amplitude: 5px
duration: 300ms
offset = amplitude * (1 - elapsed/duration) * random_direction
```

Applied via `ctx.translate(offsetX, offsetY)` before rendering. Deactivated when `elapsed >= duration`.

## Particle Trail

- Emitted every 3 frames during playing state.
- Position: ghosty center (x + 16, y + 16).
- Radius: random in [2, 4] px.
- Drift: 60 px/s downward.
- Lifetime: 400ms with linear opacity decay from 0.8 to 0.
- Color: matches current character variant tint.

## Character Variant Transitions

- Triggered at milestones (every 100 points).
- Linear blend over 500ms: `variantProgress += dt / 0.5`.
- Tint applied via `globalCompositeOperation: 'multiply'` on the sprite.
- Tint colors cycle: null → Gold → Coral → Purple → Emerald → Pink (wrapping).
