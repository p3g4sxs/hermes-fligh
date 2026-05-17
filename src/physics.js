import { CONFIG } from './config.js';

/**
 * Applies gravity acceleration to Ghosty's vertical velocity.
 * @param {object} ghosty - The ghosty state object with vy property.
 * @param {number} dt - Delta time in seconds.
 */
export function applyGravity(ghosty, dt) {
  ghosty.vy += CONFIG.physics.gravity * dt;
}

/**
 * Applies a flap (jump) by setting Ghosty's vertical velocity to the
 * configured flap velocity. This is an absolute set, not additive.
 * @param {object} ghosty - The ghosty state object with vy property.
 */
export function applyFlap(ghosty) {
  ghosty.vy = CONFIG.physics.flapVelocity;
}

/**
 * Clamps Ghosty's vertical velocity within terminal velocity bounds.
 * @param {object} ghosty - The ghosty state object with vy property.
 */
export function clampVelocity(ghosty) {
  if (ghosty.vy > CONFIG.physics.terminalVelocityDown) {
    ghosty.vy = CONFIG.physics.terminalVelocityDown;
  } else if (ghosty.vy < CONFIG.physics.terminalVelocityUp) {
    ghosty.vy = CONFIG.physics.terminalVelocityUp;
  }
}

/**
 * Updates Ghosty's vertical position based on current velocity and delta time.
 * @param {object} ghosty - The ghosty state object with y and vy properties.
 * @param {number} dt - Delta time in seconds.
 */
export function updatePosition(ghosty, dt) {
  ghosty.y += ghosty.vy * dt;
}

/**
 * Prevents Ghosty's collision circle from going above the top edge of the canvas.
 * Uses the circle collision model: circle center is at ghosty.y + spriteSize/2,
 * circle top = center - hitboxRadius. If circle top <= 0, clamp position and zero velocity.
 * @param {object} ghosty - The ghosty state object with y and vy properties.
 */
export function clampToCanvas(ghosty) {
  const centerOffset = CONFIG.ghosty.spriteSize / 2;
  const radius = CONFIG.ghosty.hitboxRadius;
  // Circle top = ghosty.y + centerOffset - radius
  const circleTop = ghosty.y + centerOffset - radius;

  if (circleTop <= 0) {
    // Clamp so circle top = 0: ghosty.y = -(centerOffset - radius)
    ghosty.y = -(centerOffset - radius);
    ghosty.vy = 0;
  }
}
