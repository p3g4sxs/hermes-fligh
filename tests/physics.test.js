import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { applyGravity, applyFlap, clampVelocity, updatePosition } from '../src/physics.js';

/**
 * Property-based tests for the physics module.
 * Uses fast-check with at least 100 iterations per property.
 *
 * CONFIG values used:
 *   gravity = 800 px/s²
 *   flapVelocity = -300 px/s
 *   terminalVelocityDown = 600 px/s
 *   terminalVelocityUp = -400 px/s
 */

describe('Physics Property Tests', () => {
  /**
   * Property 1: Physics step correctness
   * For any ghosty with random vy and any positive dt, after applyGravity
   * the new vy should equal old_vy + 800 * dt. After updatePosition,
   * new y should equal old_y + new_vy * dt.
   *
   * **Validates: Requirements 2.1, 2.5, 2.6**
   */
  it('Property 1: gravity application and position update are correct for random vy and dt', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1000, max: 1000, noNaN: true }),  // initial vy
        fc.double({ min: 0.001, max: 0.5, noNaN: true }),   // dt in seconds
        fc.double({ min: -500, max: 500, noNaN: true }),    // initial y
        (initialVy, dt, initialY) => {
          const ghosty = { y: initialY, vy: initialVy };

          // Apply gravity
          applyGravity(ghosty, dt);
          const expectedVy = initialVy + 800 * dt;
          expect(ghosty.vy).toBeCloseTo(expectedVy, 4);

          // Apply position update
          const vyAfterGravity = ghosty.vy;
          updatePosition(ghosty, dt);
          const expectedY = initialY + vyAfterGravity * dt;
          expect(ghosty.y).toBeCloseTo(expectedY, 4);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2: Flap sets velocity absolutely
   * For any ghosty with random vy (range -1000 to 1000), after applyFlap,
   * vy should be exactly -300.
   *
   * **Validates: Requirements 2.2**
   */
  it('Property 2: flap always sets vy to -300 regardless of prior velocity', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1000, max: 1000, noNaN: true }),  // any prior vy
        (initialVy) => {
          const ghosty = { y: 100, vy: initialVy };

          applyFlap(ghosty);

          expect(ghosty.vy).toBe(-300);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 3: Velocity is always capped within terminal bounds
   * For any ghosty with random vy (range -10000 to 10000), after clampVelocity,
   * vy should be in [-400, 600].
   *
   * **Validates: Requirements 2.3, 2.4**
   */
  it('Property 3: velocity is always clamped within terminal bounds [-400, 600]', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -10000, max: 10000, noNaN: true }),  // any velocity
        (initialVy) => {
          const ghosty = { y: 100, vy: initialVy };

          clampVelocity(ghosty);

          expect(ghosty.vy).toBeGreaterThanOrEqual(-400);
          expect(ghosty.vy).toBeLessThanOrEqual(600);
        }
      ),
      { numRuns: 100 }
    );
  });
});
