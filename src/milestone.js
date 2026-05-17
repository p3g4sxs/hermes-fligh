/**
 * Milestone detection, background color cycling, and character variant transitions.
 *
 * Milestones trigger every CONFIG.milestone.interval (100) points. Each milestone
 * advances the background color and character variant tint, cycling through the
 * predefined arrays with wrapping. Variant transitions blend linearly over
 * CONFIG.milestone.transitionDuration (500ms).
 */
import { CONFIG } from './config.js';

/**
 * Checks whether the given score crosses a new milestone threshold.
 * If triggered, advances milestoneIndex and starts a variant transition.
 *
 * @param {number} score - Current player score
 * @param {object} state - Game state (mutated in place)
 * @returns {boolean} true if a new milestone was triggered
 */
export function checkMilestone(score, state) {
  if (score <= 0) return false;
  if (score % CONFIG.milestone.interval !== 0) return false;
  if (state.milestoneIndex >= score / CONFIG.milestone.interval) return false;

  // Advance milestone index
  state.milestoneIndex = score / CONFIG.milestone.interval;

  // Start variant transition
  state.ghosty.prevVariantIndex = state.ghosty.variantIndex;
  state.ghosty.variantIndex = state.milestoneIndex % CONFIG.milestone.variantTints.length;
  state.ghosty.variantProgress = 0;

  return true;
}

/**
 * Returns the background color for a given milestone index, wrapping through
 * the predefined backgroundTones array.
 *
 * @param {number} index - Milestone index (0 = default, 1 = first milestone, etc.)
 * @returns {string} CSS color string
 */
export function getMilestoneColor(index) {
  const tones = CONFIG.milestone.backgroundTones;
  return tones[index % tones.length];
}

/**
 * Returns the character variant tint color for a given index, wrapping through
 * the predefined variantTints array.
 *
 * @param {number} index - Variant index (0 = no tint, 1 = gold, etc.)
 * @returns {string|null} CSS color string or null for default (no tint)
 */
export function getVariantTint(index) {
  const tints = CONFIG.milestone.variantTints;
  return tints[index % tints.length];
}

/**
 * Advances the character variant transition blend progress linearly.
 * The transition completes over CONFIG.milestone.transitionDuration (500ms).
 *
 * @param {object} state - Game state (mutated in place)
 * @param {number} dt - Delta time in seconds
 */
export function updateVariantTransition(state, dt) {
  if (state.ghosty.variantProgress >= 1) return;

  const durationSeconds = CONFIG.milestone.transitionDuration / 1000;
  state.ghosty.variantProgress += dt / durationSeconds;

  // Clamp to [0, 1]
  if (state.ghosty.variantProgress > 1) {
    state.ghosty.variantProgress = 1;
  }
}
