/**
 * Scoring module for Flappy Kiro.
 *
 * Handles score detection when Ghosty passes pipes, display formatting,
 * and high score persistence via localStorage.
 */
import { CONFIG } from './config.js';

const STORAGE_KEY = 'flappyKiro_highScore';

/**
 * Checks all pipes for scoring opportunities. A pipe is considered "passed"
 * when ghosty.x > pipe.x + CONFIG.pipes.bodyWidth AND pipe.scored === false.
 * Marks scored pipes to prevent double-counting.
 *
 * @param {object} ghosty - The ghosty object with at least { x }.
 * @param {Array} pipes - Array of pipe objects with { x, scored }.
 * @returns {number} The number of newly scored pipes this frame.
 */
export function checkScoring(ghosty, pipes) {
  let newPoints = 0;
  const trailingEdge = CONFIG.pipes.bodyWidth;

  for (let i = 0; i < pipes.length; i++) {
    const pipe = pipes[i];
    if (!pipe.scored && ghosty.x > pipe.x + trailingEdge) {
      pipe.scored = true;
      newPoints++;
    }
  }

  return newPoints;
}

/**
 * Formats the score display string.
 *
 * @param {number} score - Current score.
 * @param {number} highScore - Current high score.
 * @returns {string} Formatted display string.
 */
export function formatScoreDisplay(score, highScore) {
  return `Score: ${score} | High: ${highScore}`;
}

/**
 * Loads the high score from localStorage.
 * Returns 0 if localStorage is unavailable or the stored value is invalid.
 *
 * @returns {number} The persisted high score, or 0.
 */
export function loadHighScore() {
  try {
    return parseHighScore(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 0;
  }
}

/**
 * Saves the high score to localStorage.
 * Silently fails if localStorage is unavailable.
 *
 * @param {number} score - The score to persist.
 */
export function saveHighScore(score) {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Silent failure — localStorage may be unavailable
  }
}

/**
 * Parses a raw value from localStorage into a valid high score.
 * Returns a non-negative integer, or 0 for any invalid input
 * (null, undefined, NaN, negative, float, non-numeric string).
 *
 * @param {*} raw - The raw value from localStorage.
 * @returns {number} A valid non-negative integer, or 0.
 */
export function parseHighScore(raw) {
  if (raw === null || raw === undefined) {
    return 0;
  }

  const parsed = parseInt(raw, 10);

  if (Number.isNaN(parsed) || parsed < 0) {
    return 0;
  }

  // Reject floats: if the string representation doesn't match an integer parse
  // e.g. "3.5" → parseInt gives 3, but it's not a clean integer string
  const rawStr = String(raw).trim();
  if (rawStr !== String(parsed)) {
    return 0;
  }

  return parsed;
}
