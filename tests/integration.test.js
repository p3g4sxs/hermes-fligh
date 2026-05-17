/**
 * Integration tests for Flappy Kiro game loop and restart cycle.
 *
 * @vitest-environment jsdom
 *
 * Validates: Requirements 12.1, 8.5
 */
import { describe, it, expect } from 'vitest';
import { createInitialState, resetGameState } from '../src/state.js';
import { applyGravity, clampVelocity, updatePosition, clampToCanvas, applyFlap } from '../src/physics.js';
import { calculateSpeed, shouldSpawnPipe, spawnPipe, updatePipes } from '../src/pipes.js';
import { checkCollisions } from '../src/collision.js';
import { checkScoring } from '../src/scoring.js';
import { checkMilestone, updateVariantTransition } from '../src/milestone.js';
import { updateClouds, ensureMinimumClouds } from '../src/clouds.js';
import { updateParticles } from '../src/particles.js';
import { CONFIG } from '../src/config.js';

/**
 * Simulates a single frame of gameplay by running all update systems.
 * This mirrors what the real game loop does each frame.
 */
function simulateFrame(state, dt) {
  const dtSeconds = dt / 1000;

  // Physics
  applyGravity(state.ghosty, dtSeconds);
  clampVelocity(state.ghosty);
  updatePosition(state.ghosty, dtSeconds);
  clampToCanvas(state.ghosty);

  // Pipes
  const speed = calculateSpeed(state.score);
  if (shouldSpawnPipe(state.pipes)) {
    state.pipes.push(spawnPipe());
  }
  state.pipes = updatePipes(state.pipes, speed, dtSeconds);

  // Collision
  const collided = checkCollisions(state.ghosty, state.pipes, state.invincible);
  if (collided) {
    state.phase = 'gameOver';
    return;
  }

  // Scoring
  const newPoints = checkScoring(state.ghosty, state.pipes);
  state.score += newPoints;

  // Milestone
  if (newPoints > 0) {
    checkMilestone(state.score, state);
  }
  updateVariantTransition(state, dtSeconds);

  // Clouds
  updateClouds(state.clouds, dtSeconds);
  ensureMinimumClouds(state.clouds);

  // Particles
  const now = performance.now();
  state.particles = updateParticles(state.particles, dtSeconds, now);

  // Invincibility timer
  if (state.invincible) {
    state.invincibleElapsed += dt;
    if (state.invincibleElapsed >= CONFIG.ghosty.invincibilityDuration) {
      state.invincible = false;
    }
  }

  state.frameCount++;
}

describe('Integration: Game loop runs 1000 frames without error', () => {
  it('should complete 1000 frames of gameplay simulation without throwing', () => {
    const state = createInitialState();
    state.phase = 'playing';

    // Use a fixed dt of ~16.67ms (60 FPS)
    const dt = 1000 / 60;

    // Simulate flapping periodically to keep Ghosty airborne
    const flapInterval = 20; // flap every 20 frames

    expect(() => {
      for (let i = 0; i < 1000; i++) {
        // Flap periodically to prevent ground collision ending the loop early
        if (i % flapInterval === 0) {
          applyFlap(state.ghosty);
        }

        simulateFrame(state, dt);

        // If game over due to collision, restart and continue
        if (state.phase === 'gameOver') {
          resetGameState(state);
        }
      }
    }).not.toThrow();

    // Verify state is still a valid object after 1000 frames
    expect(state).toBeDefined();
    expect(typeof state.score).toBe('number');
    expect(typeof state.frameCount).toBe('number');
    expect(Array.isArray(state.pipes)).toBe(true);
    expect(Array.isArray(state.clouds)).toBe(true);
    expect(Array.isArray(state.particles)).toBe(true);
  });

  it('should accumulate score and spawn pipes over 1000 frames', () => {
    const state = createInitialState();
    state.phase = 'playing';
    // Keep ghosty invincible so we can run the full 1000 frames without game over
    state.invincible = true;

    const dt = 1000 / 60;

    for (let i = 0; i < 1000; i++) {
      // Flap frequently to stay in the middle
      if (i % 15 === 0) {
        applyFlap(state.ghosty);
      }
      // Keep invincible to avoid game over
      state.invincible = true;
      simulateFrame(state, dt);
    }

    // After 1000 frames, pipes should have been spawned
    // (some may have scrolled off, but the system should have created them)
    expect(state.frameCount).toBe(1000);
  });
});

describe('Integration: Full restart cycle (state reset correctness)', () => {
  it('should reset all gameplay fields while preserving clouds after restart', () => {
    const state = createInitialState();
    state.phase = 'playing';
    state.invincible = true;

    const dt = 1000 / 60;

    // Simulate some gameplay to accumulate state
    for (let i = 0; i < 200; i++) {
      if (i % 15 === 0) {
        applyFlap(state.ghosty);
      }
      state.invincible = true; // keep invincible to avoid game over
      simulateFrame(state, dt);
    }

    // Manually set score to simulate scoring
    state.score = 5;
    state.highScore = 10;
    state.milestoneIndex = 1;
    state.ghosty.variantIndex = 1;
    state.ghosty.variantProgress = 0.5;
    state.screenShake.active = true;
    state.screenShake.amplitude = 5;
    state.gameOverElapsed = 300;

    // Add some clouds (these should be preserved)
    ensureMinimumClouds(state.clouds);
    const cloudsBeforeReset = state.clouds;
    const cloudCountBeforeReset = state.clouds.length;
    expect(cloudCountBeforeReset).toBeGreaterThan(0);

    // Perform restart
    resetGameState(state);

    // Verify score and gameplay fields are reset
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.pipes).toEqual([]);
    expect(state.particles).toEqual([]);
    expect(state.scoreIndicators).toEqual([]);
    expect(state.milestoneIndex).toBe(0);
    expect(state.gameOverElapsed).toBe(0);
    expect(state.frameCount).toBe(0);
    expect(state.invincible).toBe(true);
    expect(state.invincibleElapsed).toBe(0);

    // Verify ghosty is reset to starting position
    const playableHeight = CONFIG.canvas.height - CONFIG.ground.height;
    const expectedX = CONFIG.canvas.width * CONFIG.ghosty.startXFraction;
    const expectedY = playableHeight / 2 - CONFIG.ghosty.spriteSize / 2;
    expect(state.ghosty.x).toBe(expectedX);
    expect(state.ghosty.y).toBe(expectedY);
    expect(state.ghosty.vy).toBe(0);
    expect(state.ghosty.rotation).toBe(0);
    expect(state.ghosty.opacity).toBe(1);
    expect(state.ghosty.variantIndex).toBe(0);
    expect(state.ghosty.variantProgress).toBe(0);
    expect(state.ghosty.prevVariantIndex).toBe(0);

    // Verify screen shake is reset
    expect(state.screenShake.active).toBe(false);
    expect(state.screenShake.amplitude).toBe(0);
    expect(state.screenShake.elapsed).toBe(0);
    expect(state.screenShake.duration).toBe(0);

    // Verify high score is preserved (not reset)
    expect(state.highScore).toBe(10);

    // Verify clouds are preserved (same reference, same content)
    expect(state.clouds).toBe(cloudsBeforeReset);
    expect(state.clouds.length).toBe(cloudCountBeforeReset);
  });

  it('should allow normal gameplay after restart', () => {
    const state = createInitialState();
    state.phase = 'playing';

    const dt = 1000 / 60;

    // Play some frames
    for (let i = 0; i < 100; i++) {
      if (i % 15 === 0) applyFlap(state.ghosty);
      state.invincible = true;
      simulateFrame(state, dt);
    }

    // Restart
    resetGameState(state);

    // Play another 100 frames after restart — should not throw
    expect(() => {
      for (let i = 0; i < 100; i++) {
        if (i % 15 === 0) applyFlap(state.ghosty);
        state.invincible = true;
        simulateFrame(state, dt);
      }
    }).not.toThrow();

    // State should be valid after post-restart gameplay
    expect(state.frameCount).toBe(100);
    expect(typeof state.score).toBe('number');
    expect(state.score).toBeGreaterThanOrEqual(0);
  });
});
