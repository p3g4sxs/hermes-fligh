# Implementation Plan: Flappy Kiro

## Overview

Implement a retro-style Flappy Bird browser game using vanilla HTML5 Canvas and ES modules. The architecture uses a centralized CONFIG object, finite state machine, circle-vs-rectangle collision detection, object pooling, and sprite batching to achieve 60 FPS. All game logic is split across 12 ES modules orchestrated by a requestAnimationFrame game loop.

**Supplementary Documentation:**
- `game-config.json` — Authoritative physics parameters in px/s units
- `ghosty-sprites.md` — Character sprite dimensions, animation frames, hitbox specs
- `audio-assets.md` — Sound design specifications and Web Audio synthesis details
- `ui-mockups.md` — Interface layouts for all game screens

**Updated Physics Values (from `game-config.json`, in px/s units):**
- Gravity: 800 px/s²
- Jump velocity: -300 px/s
- Wall/pipe speed: 120 px/s
- Gap size: 140px
- Wall spacing: 350px
- Sprite size: 32×32px
- Hitbox radius: 12px

## Tasks

- [x] 1. Set up project structure, configuration, and core state
  - [x] 1.1 Create `index.html` entry point and `src/config.js` module with values from `game-config.json`
    - Create `index.html` with a 400×600 canvas element, ES module script tag pointing to `src/main.js`, and a `<noscript>` fallback message
    - Create `src/config.js` exporting the full CONFIG object with all physics, canvas, ghosty, pipes, collision, optimization, scoring, milestone, gameOver, audio, particles, clouds, ground, and render constants
    - **Load/align values from `game-config.json`**: gravity 800 px/s², jump velocity -300 px/s, terminal velocity down 600 px/s, terminal velocity up -400 px/s, wall speed 120 px/s, gap size 140px, wall spacing 350px, sprite size 32×32px, hitbox radius 12px
    - Validate that CONFIG values match the authoritative `game-config.json` parameters (units are px/s, convert to per-frame by dividing by target FPS or use dt-based multiplication)
    - _Reference: `game-config.json`_
    - _Requirements: 1.1, 12.4_

  - [x] 1.2 Create `src/state.js` with game state factory and reset functions
    - Implement `createInitialState()` returning the full GameState object (phase, score, highScore, ghosty, pipes, clouds, particles, scoreIndicators, screenShake, invincible, milestoneIndex, gameOverElapsed, frameCount)
    - Implement `resetGameState(state)` that resets all fields for restart while preserving clouds
    - Use 32×32 sprite size and 12px hitbox radius from `game-config.json` / `ghosty-sprites.md` for ghosty defaults
    - _Reference: `game-config.json`, `ghosty-sprites.md`_
    - _Requirements: 1.2, 1.3, 8.5, 7.5_

  - [x] 1.3 Create `src/input.js` for keyboard, mouse, and touch event handling
    - Bind spacebar, click, and tap events for flap/start actions
    - Bind Escape and P keys for pause toggle
    - Dispatch actions based on current game phase (start, playing, paused, gameOver)
    - _Requirements: 1.6, 2.2, 9.1, 9.5, 8.5, 8.6_

- [x] 2. Implement physics and player mechanics
  - [x] 2.1 Create `src/physics.js` with gravity, flap, velocity clamping, and position update
    - Implement `applyGravity(ghosty, dt)` adding gravity × dt to vy (gravity = 800 px/s² from `game-config.json`)
    - Implement `applyFlap(ghosty)` setting vy to jump velocity (-300 px/s from `game-config.json`)
    - Implement `clampVelocity(ghosty)` capping vy within terminal bounds (down: 600 px/s, up: -400 px/s)
    - Implement `updatePosition(ghosty, dt)` updating y by vy × dt
    - Implement `clampToCanvas(ghosty)` preventing circle (radius 12px) from going above top edge (sets y and vy=0)
    - _Reference: `game-config.json` for all physics constants_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [x] 2.2 Write property tests for physics (Properties 1-3)
    - **Property 1: Physics step correctness** — verify gravity application and position update with random vy and dt
    - **Property 2: Flap sets velocity absolutely** — verify flap always sets vy to -300 px/s regardless of prior vy
    - **Property 3: Velocity is always capped within terminal bounds** — verify clamping for random velocities
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**

- [x] 3. Implement pipe system with progressive difficulty
  - [x] 3.1 Create `src/pipes.js` with pipe spawning, scrolling, speed calculation, and removal
    - Implement `calculateSpeed(score)` using the progressive difficulty formula (base speed 120 px/s, increment 15 px/s per 10 points, max 250 px/s from `game-config.json`)
    - Implement `shouldSpawnPipe(pipes)` checking horizontal spacing (350px from `game-config.json`)
    - Implement `spawnPipe()` creating a pipe with randomized gap center within valid bounds (gap size 140px, min edge distance 60px)
    - Implement `updatePipes(pipes, speed, dt)` scrolling pipes left and removing off-screen ones
    - Implement `getTopRect(pipe)`, `getBottomRect(pipe)`, `getTopCapRect(pipe)`, `getBottomCapRect(pipe)` returning AABB rectangles
    - _Reference: `game-config.json` for wall speed, gap size, spacing, and difficulty scaling_
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 3.2 Write property tests for pipes (Properties 4-6)
    - **Property 4: Pipe gap placement is within valid bounds** — verify gap center respects minEdgeDistance
    - **Property 5: Progressive speed formula** — verify speed calculation matches formula and never exceeds max speed (250 px/s)
    - **Property 6: Pipe scrolling and removal** — verify position decreases by speed×dt and off-screen pipes are removed
    - **Validates: Requirements 3.2, 3.3, 3.5, 3.6, 3.7**

- [x] 4. Implement collision detection system
  - [x] 4.1 Create `src/collision.js` with circle-vs-rectangle collision, ground/ceiling checks
    - Implement `getCollisionCircle(ghosty)` returning {cx, cy, r} based on sprite center (16,16 offset for 32×32 sprite) and hitbox radius (12px from `game-config.json` / `ghosty-sprites.md`)
    - Implement `circleRectOverlap(circle, rect)` using closest-point-on-rect algorithm
    - Implement `checkPipeCollisions(ghosty, pipes)` testing circle against all pipe segment and cap rectangles
    - Implement `checkGroundCollision(ghosty)` checking if circle bottom >= ground top
    - Implement `checkCeilingCollision(ghosty)` checking if circle top <= 0
    - Implement `checkCollisions(ghosty, pipes, invincible)` combining all checks with invincibility suppression
    - _Reference: `ghosty-sprites.md` for hitbox radius 12px and center offset (16,16)_
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.9_

  - [x] 4.2 Write property tests for collision (Properties 7-9, 24-25)
    - **Property 7: Circle-vs-rectangle overlap detection correctness** — verify with random circles and rectangles
    - **Property 8: Collision circle and pipe rectangle computation** — verify geometry derivation from positions (32×32 sprite, 12px radius)
    - **Property 9: Invincibility suppresses collision** — verify no collision reported during invincibility window
    - **Property 24: Ground collision via circle boundary** — verify ground detection at correct y position
    - **Property 25: Ceiling clamp via circle boundary** — verify clamping when circle top <= 0
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.9, 2.7**

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement scoring and high score persistence
  - [x] 6.1 Create `src/scoring.js` with score detection, display formatting, and localStorage persistence
    - Implement `checkScoring(ghosty, pipes)` incrementing score when ghosty.x passes pipe trailing edge, marking pipe as scored
    - Implement `formatScoreDisplay(score, highScore)` returning "Score: {score} | High: {highScore}"
    - Implement `loadHighScore()` reading from localStorage with try/catch
    - Implement `saveHighScore(score)` writing to localStorage with try/catch
    - Implement `parseHighScore(raw)` validating stored value (returns non-negative integer or 0)
    - _Requirements: 5.1, 5.2, 5.4, 6.1, 6.2, 6.3, 6.4_

  - [x] 6.2 Write property tests for scoring (Properties 10-13)
    - **Property 10: Scoring correctness and idempotence** — verify score increments exactly once per pipe
    - **Property 11: Score display format** — verify format string for random score/highScore values
    - **Property 12: High score update logic** — verify update only when currentScore > storedHighScore
    - **Property 13: High score parsing from storage** — verify parsing of valid/invalid localStorage values
    - **Validates: Requirements 5.1, 5.2, 5.4, 6.2, 6.3**

- [x] 7. Implement milestone and character variant system
  - [x] 7.1 Create `src/milestone.js` with milestone detection, color cycling, and variant transitions
    - Implement `checkMilestone(score, state)` detecting 100-point threshold crossings
    - Implement `getMilestoneColor(index)` returning background color with wrapping
    - Implement `getVariantTint(index)` returning character tint with wrapping (tints from `ghosty-sprites.md`: Gold, Coral, Purple, Emerald, Pink)
    - Implement `updateVariantTransition(state, dt)` advancing blend progress linearly over 500ms
    - _Reference: `ghosty-sprites.md` for character variant tint colors and transition timing_
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_

  - [x] 7.2 Write property tests for milestones (Properties 14, 23)
    - **Property 14: Milestone trigger and cycling** — verify trigger at multiples of 100 and correct wrapping
    - **Property 23: Character variant transition interpolation** — verify linear blend progress over transition duration
    - **Validates: Requirements 7.1, 7.4, 14.2, 14.4, 14.5**

- [x] 8. Implement cloud and particle systems
  - [x] 8.1 Create `src/clouds.js` with parallax cloud layers, scrolling, and recycling
    - Implement `createCloud(layer)` generating cloud with layer-appropriate size, opacity, and speed (speeds from `game-config.json`: fg 90 px/s, mid 60 px/s, bg 30 px/s)
    - Implement `updateClouds(clouds, dt)` scrolling all clouds left at their layer speed
    - Implement `ensureMinimumClouds(clouds)` maintaining at least 2 clouds per layer
    - Implement cloud recycling: reposition off-screen clouds to right edge at new random y within upper 2/3
    - _Reference: `game-config.json` for cloud layer speeds and dimensions_
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7_

  - [x] 8.2 Write property tests for clouds (Properties 20-22)
    - **Property 20: Cloud layer properties invariant** — verify width, opacity, speed match layer ranges
    - **Property 21: Cloud recycling positions** — verify respawned clouds are at right edge with valid y
    - **Property 22: Minimum cloud count per layer** — verify at least 2 clouds per layer after update
    - **Validates: Requirements 13.2, 13.3, 13.4, 13.5, 13.7**

  - [x] 8.3 Create `src/particles.js` with particle emission, fade, and removal
    - Implement `emitParticle(ghosty)` creating particle at ghosty position with random radius in [minRadius, maxRadius]
    - Implement `updateParticles(particles, dt)` fading opacity linearly and removing expired particles
    - Implement `getParticleOpacity(particle, now)` calculating opacity based on elapsed time vs lifetime
    - _Requirements: 10.5, 10.6_

  - [x] 8.4 Write property tests for particles (Property 17)
    - **Property 17: Particle lifecycle** — verify opacity decay formula and radius bounds
    - **Validates: Requirements 10.5, 10.6**

- [x] 9. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Implement audio system
  - [x] 10.1 Create `src/audio.js` with sound loading, playback, and Web Audio API synthesis per `audio-assets.md`
    - Implement sound loading for jump.wav (short whoosh, 0.1s) and game_over.wav (soft thud, 0.3s) with error handling (null on failure)
    - Implement Web Audio API synthesis for score chime (C5→E5 sine sweep, 0.2s with exponential decay per `audio-assets.md`)
    - Implement Web Audio API synthesis for milestone arpeggio (C5→E5→G5 square waves staggered 150ms, 0.5s total per `audio-assets.md`)
    - Implement Web Audio API synthesis for background music loop (8-16s chiptune melody, square/triangle waves per `audio-assets.md`)
    - Implement volume control (background music ≤ 25% via bgMusicVolume, SFX at 60% via sfxVolume)
    - Implement pause/resume for background music (pause on Pause_State, stop on collision, restart on game restart)
    - Handle autoplay policy by starting AudioContext on first user gesture
    - Implement error handling: AudioContext failure → silent mode, .wav load failure → synthesis fallback
    - _Reference: `audio-assets.md` for all sound specifications, durations, frequencies, and architecture_
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 8.1, 9.6_

- [x] 11. Implement renderer with sprite batching and layer ordering
  - [x] 11.1 Create `src/renderer.js` with full rendering pipeline per `ghosty-sprites.md` and `ui-mockups.md`
    - Implement background rendering (light blue #87CEEB fill + noise texture via off-screen canvas)
    - Implement cloud rendering per layer (background → midground → foreground interleaved with pipes)
    - Implement pipe rendering with body and cap batching (same fillStyle per group, green #4CAF50 body, darker #388E3C caps)
    - Implement Ghosty rendering with 32×32px sprite from `assets/ghosty.png`, aspect-ratio scaling, variant tint overlay (`globalCompositeOperation: 'multiply'`), rotation, and opacity
    - **Implement animation states from `ghosty-sprites.md`:**
      - Idle state: 2 frames at 400ms each (gentle bob, 2px vertical shift) — used during start/menu
      - Flap state: 3 frames at 100ms each (squish → normal → stretch) — triggered on each input
      - Death state: 4 frames at 125ms each (flash + tumble rotation 0°→90°→180°→270°) — triggered on collision
    - Implement fallback placeholder shape if sprite fails to load (24×24 white circle with two black dot eyes per `ghosty-sprites.md`)
    - Implement ground bar rendering (dark navy #1a1a2e, full width, 30px height, off-screen canvas for static element)
    - Implement particle trail rendering (2-4px radius circles matching current variant tint)
    - Implement score indicator floating "+1" text with fade and drift (18px bold, 600ms duration, 30px upward drift)
    - **Implement UI layouts from `ui-mockups.md`:**
      - Main menu: "FLAPPY KIRO" title centered upper third, Ghosty idle animation centered, "Press SPACE or tap to start" prompt, high score display, parallax clouds scrolling
      - In-game HUD: Score display at bottom center ("Score: X | High: Y"), white text with 2px dark shadow, 16px monospace font
      - Pause overlay: Semi-transparent dark layer (rgba(0,0,0,0.5)), "PAUSED" centered large bold white text, "Press ESC or P to resume" instruction below
      - Game over screen: "GAME OVER" title, final score displayed prominently, "NEW HIGH!" badge (conditional), "Press any key to restart" prompt (appears after 500ms cooldown)
    - Implement screen shake offset application with linear decay
    - Render in correct layer order: background → bg clouds → mid clouds → pipes → fg clouds → particles → ghosty → ground → score indicators → score display → overlays
    - _Reference: `ghosty-sprites.md` for sprite dimensions, animation states, and fallback; `ui-mockups.md` for all screen layouts and typography_
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 1.1, 1.2, 1.3, 1.4, 1.5, 1.7, 4.7, 4.8, 5.3, 8.3, 8.4, 9.3, 9.4_

- [x] 12. Implement game loop and state machine orchestration
  - [x] 12.1 Create `src/main.js` with game loop, state machine, and module wiring
    - Implement requestAnimationFrame loop with delta-time calculation and capping at 250ms
    - Implement state machine transitions: start→playing, playing→paused, paused→playing, playing→gameOver, gameOver→playing
    - Wire all modules together: on each frame call physics, pipes, collision, scoring, milestone, particles, clouds, renderer based on current state
    - Implement game over cooldown timer (500ms before accepting restart input)
    - Implement invincibility timer after game start (500ms from `game-config.json`)
    - Implement particle emission every 3 frames during playing state
    - Implement screen shake update logic
    - Handle canvas context check at startup (abort with error message if unavailable)
    - _Requirements: 12.1, 12.2, 12.3, 1.6, 4.6, 8.2, 8.5, 8.6, 9.2_

  - [x] 12.2 Write property tests for game loop utilities (Properties 15-16, 18-19)
    - **Property 15: Game over input cooldown** — verify input accepted only after cooldown elapsed
    - **Property 16: Pause freezes all state** — verify no state changes during paused update
    - **Property 18: Screen shake decay** — verify linear amplitude decay over duration
    - **Property 19: Delta-time capping** — verify dt is capped at CONFIG.physics.deltaTimeCap (250ms)
    - **Validates: Requirements 8.5, 8.6, 9.2, 10.7, 12.3**

- [x] 13. Set up test infrastructure and integration tests
  - [x] 13.1 Set up Vitest with jsdom and fast-check, create test configuration
    - Install vitest, jsdom, and fast-check as dev dependencies
    - Create `vitest.config.js` with jsdom environment
    - Create test directory structure (`tests/`)
    - Write a sample integration test verifying the game loop runs 1000 frames without error
    - Write integration test for full restart cycle (state reset correctness)
    - _Requirements: 12.1, 8.5_

- [x] 14. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties using fast-check with 100+ iterations
- Unit tests validate specific examples and edge cases
- The game uses vanilla JavaScript ES modules — no build tools or frameworks required
- All CONFIG constants are centralized in `src/config.js` — values MUST align with `game-config.json` (authoritative source for physics in px/s units)
- Object pooling (pipes, particles, score indicators) is handled within respective modules
- **Supplementary docs**: `game-config.json` (physics), `ghosty-sprites.md` (sprites/animation), `audio-assets.md` (sound design), `ui-mockups.md` (UI layouts) should be referenced during implementation of relevant tasks

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1", "3.1", "4.1", "6.1", "7.1", "8.1", "8.3"] },
    { "id": 3, "tasks": ["2.2", "3.2", "4.2", "6.2", "7.2", "8.2", "8.4"] },
    { "id": 4, "tasks": ["10.1"] },
    { "id": 5, "tasks": ["11.1"] },
    { "id": 6, "tasks": ["12.1", "13.1"] },
    { "id": 7, "tasks": ["12.2"] }
  ]
}
```
