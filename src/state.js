/**
 * Game state factory and reset functions.
 *
 * Creates the canonical GameState object used throughout the game loop.
 * All default values are derived from the centralized CONFIG.
 */
import { CONFIG } from './config.js';

/**
 * Creates the initial game state with all fields set to their starting values.
 * @returns {object} The full GameState object.
 */
export function createInitialState() {
  const playableHeight = CONFIG.canvas.height - CONFIG.ground.height;
  const ghostyX = CONFIG.canvas.width * CONFIG.ghosty.startXFraction;
  const ghostyY = playableHeight / 2 - CONFIG.ghosty.spriteSize / 2;

  return {
    phase: 'start',
    score: 0,
    highScore: 0,
    ghosty: {
      x: ghostyX,
      y: ghostyY,
      vy: 0,
      rotation: 0,
      opacity: 1,
      variantIndex: 0,
      variantProgress: 0,
      prevVariantIndex: 0,
    },
    pipes: [],
    clouds: [],
    particles: [],
    scoreIndicators: [],
    screenShake: {
      active: false,
      amplitude: 0,
      elapsed: 0,
      duration: 0,
    },
    invincible: true,
    invincibleElapsed: 0,
    milestoneIndex: 0,
    gameOverElapsed: 0,
    frameCount: 0,
    laser: {
      ready: true,
      cooldownElapsed: 0,
      firing: false,
      beamElapsed: 0,
      beamTargetX: 0,
      beamTargetY: 0,
    },
  };
}

/**
 * Resets the game state for a restart while preserving clouds for visual continuity.
 * @param {object} state - The current game state to reset in place.
 * @returns {object} The mutated state object (same reference).
 */
export function resetGameState(state) {
  const playableHeight = CONFIG.canvas.height - CONFIG.ground.height;
  const ghostyX = CONFIG.canvas.width * CONFIG.ghosty.startXFraction;
  const ghostyY = playableHeight / 2 - CONFIG.ghosty.spriteSize / 2;

  state.phase = 'playing';
  state.score = 0;
  // highScore is preserved — it persists across sessions

  state.ghosty.x = ghostyX;
  state.ghosty.y = ghostyY;
  state.ghosty.vy = 0;
  state.ghosty.rotation = 0;
  state.ghosty.opacity = 1;
  state.ghosty.variantIndex = 0;
  state.ghosty.variantProgress = 0;
  state.ghosty.prevVariantIndex = 0;

  state.pipes = [];
  // clouds are preserved for visual continuity
  state.particles = [];
  state.scoreIndicators = [];

  state.screenShake.active = false;
  state.screenShake.amplitude = 0;
  state.screenShake.elapsed = 0;
  state.screenShake.duration = 0;

  state.invincible = true;
  state.invincibleElapsed = 0;
  state.milestoneIndex = 0;
  state.gameOverElapsed = 0;
  state.frameCount = 0;

  state.laser.ready = true;
  state.laser.cooldownElapsed = 0;
  state.laser.firing = false;
  state.laser.beamElapsed = 0;

  return state;
}
