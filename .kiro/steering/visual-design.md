# Visual Design — Flappy Kiro

Guidelines for sprite rendering, animation systems, particle effects, and visual feedback. Reference `ghosty-sprites.md` and `ui-mockups.md` for authoritative specs.

## Color Palette

| Element | Color | Hex |
|---------|-------|-----|
| Background (default) | Light blue | `#87CEEB` |
| Pipe body | Green | `#4CAF50` |
| Pipe cap | Dark green | `#388E3C` |
| Ground bar | Dark navy | `#1a1a2e` |
| HUD text | White | `#ffffff` |
| Milestone: Gold | Gold | `#FFD700` |
| Milestone: Coral | Coral | `#FF6B6B` |
| Milestone: Purple | Purple | `#A78BFA` |
| Milestone: Emerald | Emerald | `#34D399` |
| Milestone: Pink | Pink | `#F472B6` |

## Sprite Rendering

### Ghosty Sprite

- Source: `assets/ghosty.png` (32×32px base).
- Render at sprite center using `ctx.drawImage` with aspect-ratio scaling.
- Always draw centered at the entity's midpoint (translate to center, draw at -w/2, -h/2).

### Fallback Placeholder

If sprite fails to load, render:
- 24×24 white circle (body).
- Two 4px black circles (eyes) offset at (-4, -2) and (4, -2) from center.

### Variant Tint Overlay

Apply color tint to the sprite using canvas compositing:

```javascript
// Draw sprite first
ctx.drawImage(sprite, -w/2, -h/2, w, h);

// Then overlay tint
if (tintColor) {
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = tintColor;
  ctx.fillRect(-w/2, -h/2, w, h);
  ctx.globalCompositeOperation = 'source-over';
}
```

## Animation System

### Animation States

| State | Frames | Duration/Frame | Behavior |
|-------|--------|----------------|----------|
| Idle | 2 | 400ms | Gentle 2px vertical bob |
| Flap | 3 | 100ms | Squish → Normal → Stretch |
| Death | 4 | 125ms | Flash + tumble (0°→90°→180°→270°) |

### Frame Advancement

Advance frames based on elapsed time, not frame count:

```javascript
animation.elapsed += dt * 1000;
if (animation.elapsed >= frameDuration) {
  animation.elapsed -= frameDuration;
  animation.frame++;
}
```

### Animation Triggers

- **Flap**: triggered on each player input during playing state. Returns to idle on completion.
- **Death**: triggered on collision. Stays on last frame indefinitely.
- **Idle**: default state during start/menu and after flap completes.

### Squish/Stretch (Flap Animation)

```javascript
// Frame 0: squish (compressed vertically)
drawH = spriteSize - 4;  // 28px

// Frame 1: normal
drawH = spriteSize;      // 32px

// Frame 2: stretch (elongated vertically)
drawH = spriteSize + 4;  // 36px
```

### Death Tumble

Rotation per frame: `[0°, 90°, 180°, 270°]`. Combined with opacity flash: `[1.0, 0.5, 1.0, 0.5]`.

## Particle Effects

### Trail Particles

- Emitted at ghosty center every 3 frames during playing state.
- Radius: random in [2, 4] px.
- Color: matches current variant tint (white if no tint).
- Drift: 60 px/s downward.
- Lifetime: 400ms.
- Opacity: linear decay from 0.8 → 0.

### Rendering Particles

```javascript
ctx.save();
ctx.globalAlpha = opacity;
ctx.fillStyle = tintColor || '#ffffff';
ctx.beginPath();
ctx.arc(Math.round(x), Math.round(y), radius, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
```

### Score Indicators

- Floating "+1" text at scored pipe position.
- Font: bold 18px monospace.
- Duration: 600ms.
- Drift: 30px upward (linear).
- Opacity: linear decay from 1 → 0.
- Shadow: 1px dark offset for readability.

## Parallax Clouds

### Layer Properties

| Layer | Width | Opacity | Speed |
|-------|-------|---------|-------|
| Foreground | 80–120px | 0.6–0.8 | 90 px/s |
| Midground | 50–80px | 0.4–0.6 | 60 px/s |
| Background | 30–50px | 0.2–0.4 | 30 px/s |

### Cloud Rendering

- Shape: white rounded rectangle (`cornerRadius: 8px`).
- Height: width × 0.4–0.6 (random aspect ratio).
- Position: upper 2/3 of playable area (above ground).
- Minimum 2 clouds per layer at all times.
- Recycle off-screen clouds to right edge with new random y.

## Screen Shake

- Amplitude: 5px, duration: 300ms.
- Decay: linear (`amplitude * (1 - elapsed/duration)`).
- Apply via `ctx.translate(offsetX, offsetY)` with random direction each frame.
- Round offsets to integers to avoid sub-pixel blur.

## UI Overlays

### Main Menu (Start State)

- Title: "FLAPPY KIRO" — bold 32px, centered at upper third, white with dark shadow.
- High score: bold 18px, centered below ghosty.
- Start prompt: 14px, pulsing opacity (`0.7 + 0.3 * sin(now / 500)`).
- Ghosty: idle animation centered on screen.

### In-Game HUD

- Score text: 16px monospace at bottom center (inside ground bar area).
- Format: `"Score: X | High: Y"`.
- White text with 2px dark shadow for contrast.

### Pause Overlay

- Dark semi-transparent fill: `rgba(0, 0, 0, 0.5)`.
- "PAUSED": bold 36px white, centered.
- Resume instruction: 14px gray below.

### Game Over Screen

- "GAME OVER": bold 32px white with shadow, upper third.
- Final score: bold 48px white, centered.
- "NEW HIGH!" badge: bold 20px gold (conditional on new record).
- Restart prompt: 14px pulsing, appears after 500ms cooldown.

## Performance Guidelines

### Draw Call Batching

- Group all pipe bodies (one `fillStyle` set), then all caps (one `fillStyle` set).
- Group all particles in a single loop (same `globalAlpha` pattern).
- Minimize `save()`/`restore()` pairs — only use when changing composite operations or alpha.

### Off-Screen Canvas Usage

Pre-render these once:
- Background noise texture (200 random short lines at 5% opacity).
- Ground bar (solid rectangle, never changes).

### Skip Off-Screen Entities

Don't draw clouds or particles that have drifted fully off-screen. The update loop handles removal, but add a guard in render for safety:

```javascript
if (entity.x + entity.width < 0 || entity.x > CONFIG.canvas.width) continue;
```

### Integer Rounding

All `fillRect`, `drawImage`, and `arc` calls should use `Math.round()` on coordinates to avoid sub-pixel rendering overhead.
