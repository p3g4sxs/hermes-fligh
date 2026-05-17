# UI Mockups and Interface Design

## Canvas Layout

- **Dimensions**: 400×600 pixels
- **Orientation**: Portrait
- **Background**: Light blue (#87CEEB) with hand-drawn texture overlay

---

## Main Menu Screen

```
┌──────────────────────────────────────┐
│                                      │
│          ☁          ☁               │
│    ☁                    ☁           │
│                                      │
│                                      │
│         ╔══════════════╗             │
│         ║  FLAPPY KIRO ║             │
│         ╚══════════════╝             │
│                                      │
│              👻                       │
│          (bobbing idle)              │
│                                      │
│                                      │
│       ┌──────────────────┐           │
│       │   ▶  PLAY        │           │
│       └──────────────────┘           │
│                                      │
│       ┌──────────────────┐           │
│       │   🏆 HIGH: 247   │           │
│       └──────────────────┘           │
│                                      │
│     "Press SPACE or tap to start"    │
│                                      │
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ ← Ground Bar
│      Score: 0 | High: 247           │
└──────────────────────────────────────┘
```

### Elements
- **Title**: "FLAPPY KIRO" in bold retro font, centered upper third
- **Ghosty**: Idle animation (bobbing), centered horizontally, middle of screen
- **Play prompt**: Text "Press SPACE or tap to start" below Ghosty
- **High score**: Displayed prominently as part of menu
- **Clouds**: Parallax scrolling in background (3 layers)
- **Ground bar**: Dark gray/navy, full width, bottom 30px

---

## In-Game HUD

```
┌──────────────────────────────────────┐
│                                      │
│  ☁        ┃┃          ☁    ┃┃      │
│           ┃┃                ┃┃      │
│     ☁    ┣┫                ┣┫      │
│                                      │
│                    +1                 │ ← Score indicator (fading)
│           👻                         │
│          ····                        │ ← Particle trail
│                                      │
│           ┣┫                ┣┫      │
│           ┃┃                ┃┃      │
│    ☁     ┃┃          ☁    ┃┃      │
│           ┃┃                ┃┃      │
│                                      │
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│      Score: 12 | High: 247          │
└──────────────────────────────────────┘
```

### Elements
- **Score display**: Bottom center, white text with dark shadow, format "Score: X | High: Y"
- **Score indicator**: Floating "+1" text at pipe position, fades upward over 600ms
- **Ghosty**: 32×32 sprite with particle trail behind
- **Particle trail**: Small circles (2-4px radius) matching variant tint, fading
- **Pipes**: Green bodies with darker green caps, scrolling right to left
- **Clouds**: Semi-transparent, 3 parallax layers at different speeds
- **Ground bar**: Static at bottom

### HUD Typography
- **Font**: Monospace or pixel-style (system fallback: "Courier New", monospace)
- **Score text size**: 16px
- **Score indicator size**: 18px, bold
- **Color**: White with 2px dark shadow for readability

---

## Pause Screen

```
┌──────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░╔══════════════╗░░░░░░░░░░░░░░│
│░░░░░░░║    PAUSED    ║░░░░░░░░░░░░░░│
│░░░░░░░╚══════════════╝░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░"Press ESC or P to resume"░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└──────────────────────────────────────┘
```

### Elements
- **Overlay**: Semi-transparent dark layer (rgba(0, 0, 0, 0.5)) over frozen game scene
- **Text**: "PAUSED" centered, large bold white text
- **Instruction**: "Press ESC or P to resume" below, smaller text
- **Background**: Frozen game state visible through overlay (pipes, ghosty, clouds all static)

---

## Game Over Screen

```
┌──────────────────────────────────────┐
│                                      │
│          ☁          ☁               │
│    ☁                    ☁           │
│                                      │
│                                      │
│         ╔══════════════╗             │
│         ║  GAME OVER   ║             │
│         ╚══════════════╝             │
│                                      │
│           Final Score:               │
│              127                     │
│                                      │
│         ┌────────────────┐           │
│         │  🏆 NEW HIGH!  │           │ ← Only if new high score
│         └────────────────┘           │
│                                      │
│       "Press any key to restart"     │
│                                      │
│                                      │
│                                      │
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│      Score: 127 | High: 247         │
└──────────────────────────────────────┘
```

### Elements
- **Title**: "GAME OVER" in bold, centered, upper portion
- **Final score**: Large number displayed prominently
- **New high score badge**: Shown only when current score exceeds previous high
- **Restart prompt**: "Press any key to restart" (appears after 500ms cooldown)
- **Score display**: Remains visible at bottom with final values
- **Background**: Static game scene (pipes frozen, ghosty in death state)

### Timing
- Game over text appears immediately on collision
- Screen shake effect plays for 300ms
- Ghosty flash/tumble animation plays for 500ms
- Restart prompt appears after 500ms cooldown
- Input ignored during cooldown period

---

## Milestone Transition (Visual Reference)

```
Score 99 → 100:
┌─────────────────┐    ┌─────────────────┐
│  Background:    │ →  │  Background:    │
│  #87CEEB (blue) │    │  #FFD700 (gold) │
│  Ghosty: white  │    │  Ghosty: gold   │
│                 │    │  🎵 Arpeggio!   │
└─────────────────┘    └─────────────────┘
        500ms blend transition
```

### Color Progression
| Score Range | Background | Ghosty Tint |
|-------------|-----------|-------------|
| 0-99 | #87CEEB (Light Blue) | None (white) |
| 100-199 | #FFD700 (Gold) | Gold |
| 200-299 | #FF6B6B (Coral) | Coral |
| 300-399 | #A78BFA (Purple) | Purple |
| 400-499 | #34D399 (Emerald) | Emerald |
| 500-599 | #F472B6 (Pink) | Pink |
| 600+ | Cycles back to Gold | Cycles |

---

## Screen Shake Effect (Visual Reference)

```
Normal:          During shake (300ms):
┌────────┐       ┌────────┐
│        │       │ ↕↔ ±5px│  (random offset, decaying)
│        │  →    │        │
│        │       │        │
└────────┘       └────────┘
```

- Amplitude: ±5px random offset
- Duration: 300ms
- Decay: Linear (amplitude decreases to 0 over duration)
- Applied to entire canvas rendering origin
