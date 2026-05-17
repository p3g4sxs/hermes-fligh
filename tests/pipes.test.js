import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { spawnPipe, calculateSpeed, updatePipes } from '../src/pipes.js';
import { CONFIG } from '../src/config.js';

describe('Pipe Property Tests', () => {
  /**
   * Property 4: Pipe gap center within valid bounds
   *
   * For any generated pipe pair, the vertical center of the gap SHALL be within
   * the range [minEdgeDistance, canvas.height - ground.height - minEdgeDistance].
   *
   * **Validates: Requirements 3.2, 3.3**
   */
  describe('Property 4: Pipe gap placement is within valid bounds', () => {
    it('gapCenterY is always within [minEdgeDistance, canvas.height - ground.height - minEdgeDistance]', () => {
      const minY = CONFIG.pipes.minEdgeDistance; // 60
      const maxY = CONFIG.canvas.height - CONFIG.ground.height - CONFIG.pipes.minEdgeDistance; // 600 - 30 - 60 = 510

      fc.assert(
        fc.property(fc.integer({ min: 0, max: 1000 }), (_iteration) => {
          const pipe = spawnPipe();
          expect(pipe.gapCenterY).toBeGreaterThanOrEqual(minY);
          expect(pipe.gapCenterY).toBeLessThanOrEqual(maxY);
        }),
        { numRuns: 200 }
      );
    });

    it('pipe starts at the right edge of the canvas', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 100 }), (_iteration) => {
          const pipe = spawnPipe();
          expect(pipe.x).toBe(CONFIG.canvas.width);
        }),
        { numRuns: 100 }
      );
    });

    it('pipe is not scored initially', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 100 }), (_iteration) => {
          const pipe = spawnPipe();
          expect(pipe.scored).toBe(false);
        }),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Property 5: Pipe speed formula correctness
   *
   * For any non-negative score value, the calculated pipe speed SHALL equal
   * min(baseSpeed + floor(score / 10) * speedIncrement, maxSpeed),
   * and SHALL never exceed maxSpeed (250 px/s).
   *
   * **Validates: Requirements 3.5**
   */
  describe('Property 5: Progressive speed formula', () => {
    it('speed matches formula min(baseSpeed + floor(score/10) * speedIncrement, maxSpeed)', () => {
      fc.assert(
        fc.property(fc.nat({ max: 10000 }), (score) => {
          const speed = calculateSpeed(score);
          const expected = Math.min(
            CONFIG.pipes.baseSpeed + Math.floor(score / 10) * CONFIG.pipes.speedIncrement,
            CONFIG.pipes.maxSpeed
          );
          expect(speed).toBeCloseTo(expected, 10);
        }),
        { numRuns: 200 }
      );
    });

    it('speed never exceeds maxSpeed (250 px/s)', () => {
      fc.assert(
        fc.property(fc.nat({ max: 100000 }), (score) => {
          const speed = calculateSpeed(score);
          expect(speed).toBeLessThanOrEqual(CONFIG.pipes.maxSpeed);
        }),
        { numRuns: 200 }
      );
    });

    it('speed is non-negative for any non-negative score', () => {
      fc.assert(
        fc.property(fc.nat({ max: 100000 }), (score) => {
          const speed = calculateSpeed(score);
          expect(speed).toBeGreaterThanOrEqual(0);
        }),
        { numRuns: 200 }
      );
    });

    it('speed at score 0 equals baseSpeed', () => {
      expect(calculateSpeed(0)).toBe(CONFIG.pipes.baseSpeed);
    });

    it('speed increases at score boundaries (multiples of 10)', () => {
      const speedAt9 = calculateSpeed(9);
      const speedAt10 = calculateSpeed(10);
      expect(speedAt10).toBe(speedAt9 + CONFIG.pipes.speedIncrement);
    });
  });

  /**
   * Property 6: Pipe scrolling and removal
   *
   * For any pipe at position x, with a given speed and positive delta-time dt,
   * after one update the pipe's new x position SHALL equal x - (speed × dt).
   * Pipes with (x + bodyWidth) < 0 SHALL be removed from the active list.
   *
   * **Validates: Requirements 3.6, 3.7**
   */
  describe('Property 6: Pipe scrolling and removal', () => {
    it('pipe position decreases by speed × dt after update', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(0), max: Math.fround(800), noNaN: true }),   // x position
          fc.float({ min: Math.fround(50), max: Math.fround(250), noNaN: true }),  // speed
          fc.float({ min: Math.fround(0.001), max: Math.fround(0.05), noNaN: true }), // dt (seconds)
          (x, speed, dt) => {
            const pipe = { x, gapCenterY: 300, scored: false };
            const pipes = [pipe];
            updatePipes(pipes, speed, dt);
            const expectedX = x - speed * dt;
            expect(pipe.x).toBeCloseTo(expectedX, 5);
          }
        ),
        { numRuns: 200 }
      );
    });

    it('pipes with x + bodyWidth < 0 are removed', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(-500), max: Math.fround(-CONFIG.pipes.bodyWidth - 1), noNaN: true }), // x far off-screen left
          (x) => {
            const pipe = { x, gapCenterY: 300, scored: false };
            const pipes = [pipe];
            const result = updatePipes(pipes, 0, 0); // no movement, just filter
            expect(result.length).toBe(0);
          }
        ),
        { numRuns: 200 }
      );
    });

    it('pipes with x + bodyWidth >= 0 are kept', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(-CONFIG.pipes.bodyWidth + 1), max: Math.fround(800), noNaN: true }), // x still on-screen
          (x) => {
            const pipe = { x, gapCenterY: 300, scored: false };
            const pipes = [pipe];
            const result = updatePipes(pipes, 0, 0); // no movement, just filter
            expect(result.length).toBe(1);
          }
        ),
        { numRuns: 200 }
      );
    });

    it('multiple pipes: only off-screen ones are removed', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.float({ min: Math.fround(-600), max: Math.fround(800), noNaN: true }),
            { minLength: 1, maxLength: 10 }
          ),
          (xPositions) => {
            const pipes = xPositions.map(x => ({ x, gapCenterY: 300, scored: false }));
            const result = updatePipes(pipes, 0, 0);
            // All remaining pipes should have x + bodyWidth >= 0
            for (const pipe of result) {
              expect(pipe.x + CONFIG.pipes.bodyWidth).toBeGreaterThanOrEqual(0);
            }
            // Count expected remaining
            const expectedCount = xPositions.filter(x => x + CONFIG.pipes.bodyWidth >= 0).length;
            expect(result.length).toBe(expectedCount);
          }
        ),
        { numRuns: 200 }
      );
    });
  });
});
