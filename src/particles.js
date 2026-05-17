/**
 * Particle trail system for Flappy Kiro.
 *
 * Emits small fading circles behind Ghosty during flight.
 * Each particle drifts downward and fades linearly over its lifetime.
 */

import { CONFIG } from './config.js';

/**
 * Creates a new particle at Ghosty's center position.
 * @param {object} ghosty - The ghosty object with x, y properties.
 * @returns {object} A new particle object.
 */
export function emitParticle(ghosty) {
  const { spriteSize } = CONFIG.ghosty;
  const { minRadius, maxRadius } = CONFIG.particles;

  return {
    x: ghosty.x + spriteSize / 2,
    y: ghosty.y + spriteSize / 2,
    radius: minRadius + Math.random() * (maxRadius - minRadius),
    createdAt: performance.now(),
  };
}

/**
 * Updates all particles: drifts them downward and removes expired ones.
 * @param {object[]} particles - Array of active particles.
 * @param {number} dt - Delta time in seconds.
 * @param {number} now - Current timestamp (performance.now()).
 * @returns {object[]} Filtered array with only alive particles.
 */
export function updateParticles(particles, dt, now) {
  const { driftY, lifetime } = CONFIG.particles;

  for (let i = 0; i < particles.length; i++) {
    particles[i].y += driftY * dt;
  }

  return particles.filter(p => (now - p.createdAt) < lifetime);
}

/**
 * Calculates the current opacity of a particle based on elapsed time.
 * Opacity decays linearly from initialOpacity to 0 over the particle lifetime.
 * @param {object} particle - A particle object with createdAt timestamp.
 * @param {number} now - Current timestamp (performance.now()).
 * @returns {number} Current opacity value (0 to initialOpacity).
 */
export function getParticleOpacity(particle, now) {
  const { lifetime, initialOpacity } = CONFIG.particles;
  const elapsed = now - particle.createdAt;

  if (elapsed >= lifetime) {
    return 0;
  }

  return initialOpacity * (1 - elapsed / lifetime);
}
