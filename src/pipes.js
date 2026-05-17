import { CONFIG } from './config.js';

/**
 * Calculates the current pipe scroll speed based on the player's score.
 * Formula: min(baseSpeed + floor(score / 10) * speedIncrement, maxSpeed)
 *
 * @param {number} score - Current player score (non-negative integer)
 * @returns {number} Current pipe speed in px/s
 */
export function calculateSpeed(score) {
  const { baseSpeed, speedIncrement, maxSpeed } = CONFIG.pipes;
  return Math.min(baseSpeed + Math.floor(score / 10) * speedIncrement, maxSpeed);
}

/**
 * Determines whether a new pipe should be spawned based on horizontal spacing.
 * A new pipe spawns when the rightmost pipe is far enough from the right edge,
 * or when there are no pipes at all.
 *
 * @param {Array} pipes - Current array of active pipe objects
 * @returns {boolean} True if a new pipe should be spawned
 */
export function shouldSpawnPipe(pipes) {
  if (pipes.length === 0) return true;

  const rightmostX = Math.max(...pipes.map(p => p.x));
  return rightmostX < CONFIG.canvas.width - CONFIG.pipes.horizontalSpacing;
}

/**
 * Tech problem labels that appear on obstacles.
 */
const TECH_PROBLEMS = [
  'High Latency',
  'API Error 500',
  'DB Timeout',
  'Memory Leak',
  'Null Pointer',
  'Race Condition',
  'Stack Overflow',
  'DNS Failure',
  'SSL Expired',
  'Deadlock',
  'OOM Kill',
  'Packet Loss',
  'CORS Blocked',
  'Auth Expired',
  'Cache Miss',
  'Disk Full',
  'CPU 100%',
  'Connection Reset',
  'Schema Mismatch',
  'Rate Limited',
];

let techProblemIndex = 0;

/**
 * Creates a new pipe object with a randomized gap center within valid bounds.
 * The pipe starts at the right edge of the canvas.
 * Each pipe gets a random tech problem label.
 */
export function spawnPipe() {
  const { minEdgeDistance } = CONFIG.pipes;
  const minY = minEdgeDistance;
  const maxY = CONFIG.canvas.height - CONFIG.ground.height - minEdgeDistance;

  const gapCenterY = minY + Math.random() * (maxY - minY);

  const label = TECH_PROBLEMS[techProblemIndex % TECH_PROBLEMS.length];
  techProblemIndex++;

  return {
    x: CONFIG.canvas.width,
    gapCenterY,
    scored: false,
    label,
  };
}

/**
 * Updates all pipes by scrolling them left and removing off-screen ones.
 * Pipes are removed when their right edge (x + bodyWidth) goes below 0.
 *
 * @param {Array} pipes - Array of active pipe objects (mutated in place)
 * @param {number} speed - Current pipe speed in px/s
 * @param {number} dt - Delta time in seconds
 * @returns {Array} Updated array with off-screen pipes removed
 */
export function updatePipes(pipes, speed, dt) {
  for (let i = 0; i < pipes.length; i++) {
    pipes[i].x -= speed * dt;
  }

  // Remove pipes that have scrolled completely off the left edge
  return pipes.filter(pipe => pipe.x + CONFIG.pipes.bodyWidth >= 0);
}

/**
 * Returns the AABB rectangle for the top pipe segment.
 *
 * @param {{ x: number, gapCenterY: number }} pipe
 * @returns {{ left: number, top: number, right: number, bottom: number }}
 */
export function getTopRect(pipe) {
  return {
    left: pipe.x,
    top: 0,
    right: pipe.x + CONFIG.pipes.bodyWidth,
    bottom: pipe.gapCenterY - CONFIG.pipes.gapHeight / 2,
  };
}

/**
 * Returns the AABB rectangle for the bottom pipe segment.
 *
 * @param {{ x: number, gapCenterY: number }} pipe
 * @returns {{ left: number, top: number, right: number, bottom: number }}
 */
export function getBottomRect(pipe) {
  return {
    left: pipe.x,
    top: pipe.gapCenterY + CONFIG.pipes.gapHeight / 2,
    right: pipe.x + CONFIG.pipes.bodyWidth,
    bottom: CONFIG.canvas.height - CONFIG.ground.height,
  };
}

/**
 * Returns the AABB rectangle for the top pipe cap (gap-facing).
 * The cap extends outward from the body by capOverhang on each side.
 *
 * @param {{ x: number, gapCenterY: number }} pipe
 * @returns {{ left: number, top: number, right: number, bottom: number }}
 */
export function getTopCapRect(pipe) {
  const { bodyWidth, capHeight, capOverhang, gapHeight } = CONFIG.pipes;
  return {
    left: pipe.x - capOverhang,
    top: pipe.gapCenterY - gapHeight / 2 - capHeight,
    right: pipe.x + bodyWidth + capOverhang,
    bottom: pipe.gapCenterY - gapHeight / 2,
  };
}

/**
 * Returns the AABB rectangle for the bottom pipe cap (gap-facing).
 * The cap extends outward from the body by capOverhang on each side.
 *
 * @param {{ x: number, gapCenterY: number }} pipe
 * @returns {{ left: number, top: number, right: number, bottom: number }}
 */
export function getBottomCapRect(pipe) {
  const { bodyWidth, capHeight, capOverhang, gapHeight } = CONFIG.pipes;
  return {
    left: pipe.x - capOverhang,
    top: pipe.gapCenterY + gapHeight / 2,
    right: pipe.x + bodyWidth + capOverhang,
    bottom: pipe.gapCenterY + gapHeight / 2 + capHeight,
  };
}
