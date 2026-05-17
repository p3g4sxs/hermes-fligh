/**
 * Main entry point and game loop orchestration for Flappy Kiro.
 *
 * Responsibilities:
 * - Initialize canvas, state, renderer, audio, and input
 * - Run the requestAnimationFrame game loop with delta-time normalization
 * - Manage state machine transitions (start → playing → paused/gameOver)
 * - Wire all subsystem modules together each frame
 */

import { CONFIG } from './config.js';
import { createInitialState, resetGameState } from './state.js';
import { setupInput } from './input.js';
import { applyGravity, applyFlap, clampVelocity, updatePosition, clampToCanvas } from './physics.js';
import { calculateSpeed, shouldSpawnPipe, spawnPipe, updatePipes } from './pipes.js';
import { checkCollisions } from './collision.js';
import { checkScoring, loadHighScore, saveHighScore } from './scoring.js';
import { checkMilestone, updateVariantTransition } from './milestone.js';
import { updateClouds, ensureMinimumClouds } from './clouds.js';
import { emitParticle, updateParticles } from './particles.js';
import {
  initAudio,
  playJump,
  playGameOver,
  playScore,
  playMilestone,
  startMusic,
  stopMusic,
  pauseMusic,
  resumeMusic,
} from './audio.js';
import {
  initRenderer,
  render,
  triggerFlapAnimation,
  triggerDeathAnimation,
  resetAnimation,
} from './renderer.js';

// ─── Bootstrap ──────────────────────────────────────────────────────────────

const canvas = document.getElementById('gameCanvas');
if (!canvas) {
  throw new Error('Flappy Kiro: Could not find #gameCanvas element.');
}

const ctx = canvas.getContext('2d');
if (!ctx) {
  document.body.innerHTML =
    '<p style="color:white;text-align:center;padding:2rem;">Flappy Kiro requires a browser that supports HTML5 Canvas 2D.</p>';
  throw new Error('Flappy Kiro: Canvas 2D context unavailable.');
}

// ─── Game State ─────────────────────────────────────────────────────────────

const state = createInitialState();
state.highScore = loadHighScore();

// ─── Timing ─────────────────────────────────────────────────────────────────

let lastTime = 0;
let frameDtMs = 0;
let audioInitialized = false;

// ─── Input Callbacks ────────────────────────────────────────────────────────

setupInput(canvas, {
  getPhase() {
    return state.phase;
  },

  onStart() {
    state.phase = 'playing';
    state.invincible = true;
    state.invincibleElapsed = 0;

    // Initialize audio on first user gesture
    if (!audioInitialized) {
      initAudio();
      audioInitialized = true;
    }
    startMusic();
  },

  onFlap() {
    applyFlap(state.ghosty);
    playJump();
    triggerFlapAnimation();
  },

  onPause() {
    state.phase = 'paused';
    pauseMusic();
  },

  onUnpause() {
    state.phase = 'playing';
    resumeMusic();
  },

  onRestart() {
    // Enforce cooldown: ignore input within 500ms of game over
    if (state.gameOverElapsed < CONFIG.gameOver.inputCooldown) {
      return;
    }

    resetGameState(state);
    state.highScore = loadHighScore();
    state.invincible = true;
    state.invincibleElapsed = 0;
    resetAnimation();

    // Initialize audio if not yet done
    if (!audioInitialized) {
      initAudio();
      audioInitialized = true;
    }
    startMusic();
  },

  onLaser() {
    if (!state.laser.ready) return;

    // Fire laser
    state.laser.ready = false;
    state.laser.cooldownElapsed = 0;
    state.laser.firing = true;
    state.laser.beamElapsed = 0;

    // Find the nearest pipe ahead of Hermes and destroy it
    const hermesCenterX = state.ghosty.x + CONFIG.ghosty.spriteSize / 2;
    const hermesCenterY = state.ghosty.y + CONFIG.ghosty.spriteSize / 2;
    state.laser.beamTargetX = CONFIG.canvas.width;
    state.laser.beamTargetY = hermesCenterY;

    // Remove the first pipe ahead of Hermes
    let destroyed = false;
    for (let i = 0; i < state.pipes.length; i++) {
      const pipe = state.pipes[i];
      if (pipe.x > hermesCenterX - 20 && !destroyed) {
        state.laser.beamTargetX = pipe.x + CONFIG.pipes.bodyWidth / 2;
        state.pipes.splice(i, 1);
        destroyed = true;
        break;
      }
    }
  },
});

// ─── Game Loop ──────────────────────────────────────────────────────────────

function gameLoop(now) {
  // Calculate delta time in ms, cap at 250ms to prevent state corruption
  frameDtMs = now - lastTime;
  if (frameDtMs > CONFIG.physics.deltaTimeCap) {
    frameDtMs = CONFIG.physics.deltaTimeCap;
  }
  const dt = frameDtMs / 1000;
  lastTime = now;

  // Update based on current state
  switch (state.phase) {
    case 'start':
      updateStart(dt, now);
      break;
    case 'playing':
      updatePlaying(dt, now);
      break;
    case 'paused':
      // No updates — just render the frozen scene
      break;
    case 'gameOver':
      updateGameOver(dt, now);
      break;
  }

  // Render every frame regardless of state
  render(ctx, state, now, dt);

  requestAnimationFrame(gameLoop);
}

// ─── State Update Functions ─────────────────────────────────────────────────

/**
 * Start state: scroll clouds for visual interest, no gameplay.
 */
function updateStart(dt, now) {
  updateClouds(state.clouds, dt);
  ensureMinimumClouds(state.clouds);
}

/**
 * Playing state: full gameplay update each frame.
 */
function updatePlaying(dt, now) {
  // ── Physics ──
  applyGravity(state.ghosty, dt);
  clampVelocity(state.ghosty);
  updatePosition(state.ghosty, dt);
  clampToCanvas(state.ghosty);

  // ── Pipes ──
  const speed = calculateSpeed(state.score);
  if (shouldSpawnPipe(state.pipes)) {
    state.pipes.push(spawnPipe());
  }
  state.pipes = updatePipes(state.pipes, speed, dt);

  // ── Collision ──
  const collided = checkCollisions(state.ghosty, state.pipes, state.invincible);
  if (collided) {
    transitionToGameOver(now);
    return; // Skip remaining updates this frame
  }

  // ── Scoring ──
  const newPoints = checkScoring(state.ghosty, state.pipes);
  if (newPoints > 0) {
    state.score += newPoints;
    createScoreIndicator(now);
    playScore();

    // Check milestone
    if (checkMilestone(state.score, state)) {
      playMilestone();
    }
  }

  // ── Variant transition ──
  updateVariantTransition(state, dt);

  // ── Particles ──
  state.frameCount++;
  if (state.frameCount % CONFIG.particles.emitInterval === 0) {
    state.particles.push(emitParticle(state.ghosty));
  }
  state.particles = updateParticles(state.particles, dt, now);

  // ── Clouds ──
  updateClouds(state.clouds, dt);
  ensureMinimumClouds(state.clouds);

  // ── Invincibility timer ──
  if (state.invincible) {
    state.invincibleElapsed += frameDtMs;
    if (state.invincibleElapsed >= CONFIG.ghosty.invincibilityDuration) {
      state.invincible = false;
    }
  }

  // ── Screen shake ──
  updateScreenShake(frameDtMs);

  // ── Laser cooldown ──
  if (!state.laser.ready) {
    state.laser.cooldownElapsed += frameDtMs;
    if (state.laser.cooldownElapsed >= CONFIG.laser.cooldown) {
      state.laser.ready = true;
      state.laser.cooldownElapsed = 0;
    }
  }

  // ── Laser beam animation ──
  if (state.laser.firing) {
    state.laser.beamElapsed += frameDtMs;
    if (state.laser.beamElapsed >= CONFIG.laser.beamDuration) {
      state.laser.firing = false;
    }
  }

  // ── Score indicators cleanup ──
  state.scoreIndicators = state.scoreIndicators.filter(
    (ind) => now - ind.createdAt < CONFIG.scoring.indicatorDuration
  );
}

/**
 * Game over state: update elapsed timer and screen shake, no gameplay.
 */
function updateGameOver(dt, now) {
  state.gameOverElapsed += frameDtMs;
  updateScreenShake(frameDtMs);
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Transitions from playing to game over state.
 */
function transitionToGameOver(now) {
  state.phase = 'gameOver';
  state.gameOverElapsed = 0;

  // Screen shake
  state.screenShake.active = true;
  state.screenShake.amplitude = CONFIG.collision.screenShakeAmplitude;
  state.screenShake.elapsed = 0;
  state.screenShake.duration = CONFIG.collision.screenShakeDuration;

  // Death animation
  triggerDeathAnimation();

  // Audio
  stopMusic();
  playGameOver();

  // Persist high score
  if (state.score > state.highScore) {
    state.highScore = state.score;
    saveHighScore(state.score);
  }
}

/**
 * Creates a floating "+1" score indicator at Ghosty's position.
 */
function createScoreIndicator(now) {
  state.scoreIndicators.push({
    x: state.ghosty.x + CONFIG.ghosty.spriteSize,
    y: state.ghosty.y,
    createdAt: now,
  });
}

/**
 * Updates screen shake elapsed time and deactivates when complete.
 */
function updateScreenShake(dtMs) {
  if (!state.screenShake.active) return;

  state.screenShake.elapsed += dtMs;
  if (state.screenShake.elapsed >= state.screenShake.duration) {
    state.screenShake.active = false;
    state.screenShake.elapsed = 0;
  }
}

// ─── Start ──────────────────────────────────────────────────────────────────

async function start() {
  await initRenderer();
  ensureMinimumClouds(state.clouds);

  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

start();
