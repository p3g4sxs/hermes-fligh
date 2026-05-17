import { CONFIG } from './config.js';
import { getTopRect, getBottomRect, getTopCapRect, getBottomCapRect } from './pipes.js';

/**
 * Computes the collision circle for Ghosty based on sprite center and hitbox radius.
 * The circle center is at the sprite center (x + spriteSize/2, y + spriteSize/2)
 * and the radius is the configured hitboxRadius (12px).
 *
 * @param {object} ghosty - The ghosty state object with x and y properties.
 * @returns {{cx: number, cy: number, r: number}} The collision circle.
 */
export function getCollisionCircle(ghosty) {
  const halfSprite = CONFIG.ghosty.spriteSize / 2;
  return {
    cx: ghosty.x + halfSprite,
    cy: ghosty.y + halfSprite,
    r: CONFIG.ghosty.hitboxRadius,
  };
}

/**
 * Tests whether a circle overlaps an axis-aligned rectangle using the
 * closest-point-on-rect algorithm.
 *
 * @param {{cx: number, cy: number, r: number}} circle - The circle to test.
 * @param {{left: number, top: number, right: number, bottom: number}} rect - The AABB rectangle.
 * @returns {boolean} True if the circle and rectangle overlap.
 */
export function circleRectOverlap(circle, rect) {
  // Find the closest point on the rectangle to the circle center
  const closestX = Math.max(rect.left, Math.min(circle.cx, rect.right));
  const closestY = Math.max(rect.top, Math.min(circle.cy, rect.bottom));

  // Compute squared distance from circle center to closest point
  const dx = circle.cx - closestX;
  const dy = circle.cy - closestY;
  const distSq = dx * dx + dy * dy;

  return distSq <= circle.r * circle.r;
}

/**
 * Checks whether Ghosty's collision circle overlaps any pipe segment or cap rectangle.
 *
 * @param {object} ghosty - The ghosty state object with x and y properties.
 * @param {Array} pipes - Array of pipe objects with x and gapCenterY properties.
 * @returns {boolean} True if Ghosty collides with any pipe.
 */
export function checkPipeCollisions(ghosty, pipes) {
  const circle = getCollisionCircle(ghosty);

  for (const pipe of pipes) {
    if (
      circleRectOverlap(circle, getTopRect(pipe)) ||
      circleRectOverlap(circle, getBottomRect(pipe)) ||
      circleRectOverlap(circle, getTopCapRect(pipe)) ||
      circleRectOverlap(circle, getBottomCapRect(pipe))
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether Ghosty's collision circle bottom has reached or passed the ground top.
 * Ground top = canvas.height - ground.height.
 *
 * @param {object} ghosty - The ghosty state object with x and y properties.
 * @returns {boolean} True if Ghosty collides with the ground.
 */
export function checkGroundCollision(ghosty) {
  const circle = getCollisionCircle(ghosty);
  const groundTop = CONFIG.canvas.height - CONFIG.ground.height;
  return (circle.cy + circle.r) >= groundTop;
}

/**
 * Checks whether Ghosty's collision circle top has reached or passed the ceiling (y=0).
 * Note: Ceiling collision is used as a clamp (handled in physics.js), not a game-over trigger.
 *
 * @param {object} ghosty - The ghosty state object with x and y properties.
 * @returns {boolean} True if Ghosty's circle top is at or above the ceiling.
 */
export function checkCeilingCollision(ghosty) {
  const circle = getCollisionCircle(ghosty);
  return (circle.cy - circle.r) <= 0;
}

/**
 * Combined collision check. Returns true if any game-ending collision is detected.
 * Ceiling collision is NOT included here — it's a clamp handled by physics.js.
 * If invincible is true, all collisions are suppressed (returns false).
 *
 * @param {object} ghosty - The ghosty state object with x and y properties.
 * @param {Array} pipes - Array of pipe objects.
 * @param {boolean} invincible - Whether Ghosty is currently invincible.
 * @returns {boolean} True if a game-ending collision occurred.
 */
export function checkCollisions(ghosty, pipes, invincible) {
  if (invincible) {
    return false;
  }

  if (checkGroundCollision(ghosty)) {
    return true;
  }

  if (checkPipeCollisions(ghosty, pipes)) {
    return true;
  }

  return false;
}
