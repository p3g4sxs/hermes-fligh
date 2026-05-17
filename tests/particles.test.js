/**
 * Property tests for particle lifecycle (Property 17).
 *
 * **Validates: Requirements 10.5, 10.6**
 *
 * Property 17: Particle lifecycle — verify opacity decay formula and radius bounds.
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { emitParticle, getParticleOpacity } from '../src/particles.js';

describe('Property 17: Particle lifecycle', () => {
  /**
   * For any particle with createdAt = T, and any now = T + elapsed where 0 <= elapsed <= 400:
   * getParticleOpacity should return 0.8 * (1 - elapsed / 400)
   *
   * **Validates: Requirements 10.5**
   */
  it('opacity decays linearly from initialOpacity to 0 over lifetime', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 100000, noNaN: true }),  // createdAt timestamp
        fc.float({ min: 0, max: 400, noNaN: true }),     // elapsed time within lifetime
        (createdAt, elapsed) => {
          const particle = { createdAt };
          const now = createdAt + elapsed;
          const opacity = getParticleOpacity(particle, now);
          const expected = 0.8 * (1 - elapsed / 400);

          expect(opacity).toBeCloseTo(expected, 5);
        }
      ),
      { numRuns: 200 }
    );
  });

  /**
   * For elapsed >= 400, opacity should be 0.
   *
   * **Validates: Requirements 10.5**
   */
  it('opacity is 0 for expired particles (elapsed >= lifetime)', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 100000, noNaN: true }),  // createdAt timestamp
        fc.float({ min: 400, max: 1000, noNaN: true }),  // elapsed time beyond lifetime
        (createdAt, elapsed) => {
          const particle = { createdAt };
          const now = createdAt + elapsed;
          const opacity = getParticleOpacity(particle, now);

          expect(opacity).toBe(0);
        }
      ),
      { numRuns: 200 }
    );
  });

  /**
   * emitParticle should produce particles with radius in [2, 4].
   *
   * **Validates: Requirements 10.6**
   */
  it('emitted particles have radius within [minRadius, maxRadius]', () => {
    fc.assert(
      fc.property(
        fc.float({ min: -500, max: 500, noNaN: true }),  // ghosty.x
        fc.float({ min: -500, max: 500, noNaN: true }),  // ghosty.y
        (x, y) => {
          const ghosty = { x, y };
          const particle = emitParticle(ghosty);

          expect(particle.radius).toBeGreaterThanOrEqual(2);
          expect(particle.radius).toBeLessThanOrEqual(4);
        }
      ),
      { numRuns: 200 }
    );
  });

  /**
   * Combined test: for random elapsed values in [0, 1000], opacity is either
   * the linear decay formula (when alive) or 0 (when expired).
   *
   * **Validates: Requirements 10.5, 10.6**
   */
  it('opacity follows decay formula for alive particles and is 0 for expired ones', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 100000, noNaN: true }),  // createdAt timestamp
        fc.float({ min: 0, max: 1000, noNaN: true }),    // elapsed time covering both alive and expired
        (createdAt, elapsed) => {
          const particle = { createdAt };
          const now = createdAt + elapsed;
          const opacity = getParticleOpacity(particle, now);

          if (elapsed >= 400) {
            expect(opacity).toBe(0);
          } else {
            const expected = 0.8 * (1 - elapsed / 400);
            expect(opacity).toBeCloseTo(expected, 5);
          }
        }
      ),
      { numRuns: 200 }
    );
  });
});
