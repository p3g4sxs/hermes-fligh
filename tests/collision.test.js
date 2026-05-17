import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  circleRectOverlap,
  getCollisionCircle,
  checkCollisions,
  checkGroundCollision,
  checkCeilingCollision,
} from '../src/collision.js';
import {
  getTopRect,
  getBottomRect,
  getTopCapRect,
  getBottomCapRect,
} from '../src/pipes.js';
import { CONFIG } from '../src/config.js';

/**
 * Property 7: Circle-vs-rectangle overlap detection correctness
 * Validates: Requirements 4.1, 4.2, 4.3
 *
 * For any circle (cx, cy, r) and axis-aligned rectangle (left, top, right, bottom),
 * circleRectOverlap returns true iff the squared distance from the circle center
 * to the nearest point on the rectangle is <= r².
 */
describe('Property 7: Circle-vs-rectangle overlap detection correctness', () => {
  it('matches independent closest-point computation for random circles and rectangles', () => {
    fc.assert(
      fc.property(
        // Circle: cx, cy in [-500, 500], r in [1, 100]
        fc.record({
          cx: fc.float({ min: -500, max: 500, noNaN: true }),
          cy: fc.float({ min: -500, max: 500, noNaN: true }),
          r: fc.float({ min: 1, max: 100, noNaN: true }),
        }),
        // Rectangle: two x coords and two y coords, then sort to get left<right, top<bottom
        fc.tuple(
          fc.float({ min: -500, max: 500, noNaN: true }),
          fc.float({ min: -500, max: 500, noNaN: true }),
          fc.float({ min: -500, max: 500, noNaN: true }),
          fc.float({ min: -500, max: 500, noNaN: true })
        ),
        (circle, [x1, x2, y1, y2]) => {
          const left = Math.min(x1, x2);
          const right = Math.max(x1, x2);
          const top = Math.min(y1, y2);
          const bottom = Math.max(y1, y2);

          // Skip degenerate rectangles (zero area)
          if (left === right || top === bottom) return;

          const rect = { left, top, right, bottom };

          // Independent computation of expected result
          const closestX = Math.max(left, Math.min(circle.cx, right));
          const closestY = Math.max(top, Math.min(circle.cy, bottom));
          const dx = circle.cx - closestX;
          const dy = circle.cy - closestY;
          const distSq = dx * dx + dy * dy;
          const expected = distSq <= circle.r * circle.r;

          expect(circleRectOverlap(circle, rect)).toBe(expected);
        }
      ),
      { numRuns: 200 }
    );
  });
});

/**
 * Property 8: Collision circle and pipe rectangle computation
 * Validates: Requirements 4.1, 4.2
 *
 * For any ghosty position (x, y), getCollisionCircle returns
 * {cx: x + 16, cy: y + 16, r: 12} (spriteSize=32, hitboxRadius=12).
 * For any pipe, getTopRect/getBottomRect/getTopCapRect/getBottomCapRect
 * match expected formulas from the design document.
 */
describe('Property 8: Collision circle and pipe rectangle computation', () => {
  it('getCollisionCircle returns correct center and radius for random ghosty positions', () => {
    const halfSprite = CONFIG.ghosty.spriteSize / 2; // 16
    const radius = CONFIG.ghosty.hitboxRadius; // 12

    fc.assert(
      fc.property(
        fc.record({
          x: fc.float({ min: -100, max: 500, noNaN: true }),
          y: fc.float({ min: -100, max: 700, noNaN: true }),
        }),
        (ghosty) => {
          const circle = getCollisionCircle(ghosty);
          expect(circle.cx).toBeCloseTo(ghosty.x + halfSprite, 5);
          expect(circle.cy).toBeCloseTo(ghosty.y + halfSprite, 5);
          expect(circle.r).toBe(radius);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('getTopRect matches expected formula for random pipes', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.float({ min: -100, max: 500, noNaN: true }),
          gapCenterY: fc.float({ min: 100, max: 500, noNaN: true }),
          scored: fc.boolean(),
        }),
        (pipe) => {
          const rect = getTopRect(pipe);
          expect(rect.left).toBeCloseTo(pipe.x, 5);
          expect(rect.top).toBe(0);
          expect(rect.right).toBeCloseTo(pipe.x + CONFIG.pipes.bodyWidth, 5);
          expect(rect.bottom).toBeCloseTo(pipe.gapCenterY - CONFIG.pipes.gapHeight / 2, 5);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('getBottomRect matches expected formula for random pipes', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.float({ min: -100, max: 500, noNaN: true }),
          gapCenterY: fc.float({ min: 100, max: 500, noNaN: true }),
          scored: fc.boolean(),
        }),
        (pipe) => {
          const rect = getBottomRect(pipe);
          expect(rect.left).toBeCloseTo(pipe.x, 5);
          expect(rect.top).toBeCloseTo(pipe.gapCenterY + CONFIG.pipes.gapHeight / 2, 5);
          expect(rect.right).toBeCloseTo(pipe.x + CONFIG.pipes.bodyWidth, 5);
          expect(rect.bottom).toBe(CONFIG.canvas.height - CONFIG.ground.height);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('getTopCapRect matches expected formula for random pipes', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.float({ min: -100, max: 500, noNaN: true }),
          gapCenterY: fc.float({ min: 100, max: 500, noNaN: true }),
          scored: fc.boolean(),
        }),
        (pipe) => {
          const rect = getTopCapRect(pipe);
          const { bodyWidth, capHeight, capOverhang, gapHeight } = CONFIG.pipes;
          expect(rect.left).toBeCloseTo(pipe.x - capOverhang, 5);
          expect(rect.top).toBeCloseTo(pipe.gapCenterY - gapHeight / 2 - capHeight, 5);
          expect(rect.right).toBeCloseTo(pipe.x + bodyWidth + capOverhang, 5);
          expect(rect.bottom).toBeCloseTo(pipe.gapCenterY - gapHeight / 2, 5);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('getBottomCapRect matches expected formula for random pipes', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.float({ min: -100, max: 500, noNaN: true }),
          gapCenterY: fc.float({ min: 100, max: 500, noNaN: true }),
          scored: fc.boolean(),
        }),
        (pipe) => {
          const rect = getBottomCapRect(pipe);
          const { bodyWidth, capHeight, capOverhang, gapHeight } = CONFIG.pipes;
          expect(rect.left).toBeCloseTo(pipe.x - capOverhang, 5);
          expect(rect.top).toBeCloseTo(pipe.gapCenterY + gapHeight / 2, 5);
          expect(rect.right).toBeCloseTo(pipe.x + bodyWidth + capOverhang, 5);
          expect(rect.bottom).toBeCloseTo(pipe.gapCenterY + gapHeight / 2 + capHeight, 5);
        }
      ),
      { numRuns: 200 }
    );
  });
});

/**
 * Property 9: Invincibility suppresses collision
 * Validates: Requirements 4.9
 *
 * checkCollisions(ghosty, pipes, true) always returns false regardless of positions.
 */
describe('Property 9: Invincibility suppresses collision', () => {
  it('returns false when invincible regardless of ghosty and pipe positions', () => {
    fc.assert(
      fc.property(
        // Ghosty at any position (including positions that would collide with ground/pipes)
        fc.record({
          x: fc.float({ min: 0, max: 400, noNaN: true }),
          y: fc.float({ min: 0, max: 600, noNaN: true }),
        }),
        // Random pipes
        fc.array(
          fc.record({
            x: fc.float({ min: -50, max: 450, noNaN: true }),
            gapCenterY: fc.float({ min: 100, max: 500, noNaN: true }),
            scored: fc.boolean(),
          }),
          { minLength: 0, maxLength: 5 }
        ),
        (ghosty, pipes) => {
          const result = checkCollisions(ghosty, pipes, true);
          expect(result).toBe(false);
        }
      ),
      { numRuns: 200 }
    );
  });
});

/**
 * Property 24: Ground collision via circle boundary
 * Validates: Requirements 4.5
 *
 * For ghosty where (cy + r) >= groundTop (570), checkGroundCollision returns true.
 * For (cy + r) < 570, returns false.
 * groundTop = CONFIG.canvas.height - CONFIG.ground.height = 600 - 30 = 570
 */
describe('Property 24: Ground collision via circle boundary', () => {
  const groundTop = CONFIG.canvas.height - CONFIG.ground.height; // 570
  const halfSprite = CONFIG.ghosty.spriteSize / 2; // 16
  const radius = CONFIG.ghosty.hitboxRadius; // 12

  it('returns true when circle bottom >= groundTop', () => {
    fc.assert(
      fc.property(
        // ghosty.y such that (ghosty.y + halfSprite + radius) >= groundTop
        // i.e., ghosty.y >= groundTop - halfSprite - radius = 570 - 16 - 12 = 542
        fc.float({ min: groundTop - halfSprite - radius, max: 700, noNaN: true }),
        fc.float({ min: 0, max: 400, noNaN: true }),
        (y, x) => {
          const ghosty = { x, y };
          expect(checkGroundCollision(ghosty)).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('returns false when circle bottom < groundTop', () => {
    // ghosty.y must be < groundTop - halfSprite - radius = 542
    // Use nextDown to get the largest float strictly below the threshold
    const maxY = Math.fround(groundTop - halfSprite - radius - 0.01);
    fc.assert(
      fc.property(
        fc.float({ min: -100, max: maxY, noNaN: true }),
        fc.float({ min: 0, max: 400, noNaN: true }),
        (y, x) => {
          const ghosty = { x, y };
          expect(checkGroundCollision(ghosty)).toBe(false);
        }
      ),
      { numRuns: 200 }
    );
  });
});

/**
 * Property 25: Ceiling clamp via circle boundary
 * Validates: Requirements 2.7
 *
 * For ghosty where (cy - r) <= 0, checkCeilingCollision returns true.
 * Otherwise returns false.
 * cy = ghosty.y + halfSprite, so (ghosty.y + halfSprite - radius) <= 0
 * i.e., ghosty.y <= radius - halfSprite = 12 - 16 = -4
 */
describe('Property 25: Ceiling clamp via circle boundary', () => {
  const halfSprite = CONFIG.ghosty.spriteSize / 2; // 16
  const radius = CONFIG.ghosty.hitboxRadius; // 12
  // Ceiling collision when ghosty.y + halfSprite - radius <= 0
  // i.e., ghosty.y <= radius - halfSprite = -4
  const threshold = radius - halfSprite; // -4

  it('returns true when circle top <= 0', () => {
    fc.assert(
      fc.property(
        // ghosty.y <= threshold (-4)
        fc.float({ min: -200, max: threshold, noNaN: true }),
        fc.float({ min: 0, max: 400, noNaN: true }),
        (y, x) => {
          const ghosty = { x, y };
          expect(checkCeilingCollision(ghosty)).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('returns false when circle top > 0', () => {
    const minY = Math.fround(threshold + 0.01);
    fc.assert(
      fc.property(
        fc.float({ min: minY, max: 600, noNaN: true }),
        fc.float({ min: 0, max: 400, noNaN: true }),
        (y, x) => {
          const ghosty = { x, y };
          expect(checkCeilingCollision(ghosty)).toBe(false);
        }
      ),
      { numRuns: 200 }
    );
  });
});
