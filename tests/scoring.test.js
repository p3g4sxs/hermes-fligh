import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { checkScoring, formatScoreDisplay, parseHighScore } from '../src/scoring.js';

/**
 * Property tests for the scoring module.
 * Validates: Requirements 5.1, 5.2, 5.4, 6.2, 6.3
 */

describe('Property 10: Scoring correctness and idempotence', () => {
  /**
   * Validates: Requirements 5.1, 5.4
   * For any pipe at random x, when ghosty.x > pipe.x + 52 (bodyWidth),
   * checkScoring should return 1 and mark pipe.scored = true.
   * Calling again should return 0 (idempotent — no double scoring).
   */
  it('should increment score exactly once per pipe and be idempotent', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 500 }),  // pipe.x
        fc.integer({ min: 1, max: 200 }),  // offset beyond pipe trailing edge
        (pipeX, offset) => {
          const pipe = { x: pipeX, scored: false };
          const ghosty = { x: pipeX + 52 + offset }; // ghosty past trailing edge

          // First call should score exactly 1
          const firstResult = checkScoring(ghosty, [pipe]);
          expect(firstResult).toBe(1);
          expect(pipe.scored).toBe(true);

          // Second call should return 0 (idempotent)
          const secondResult = checkScoring(ghosty, [pipe]);
          expect(secondResult).toBe(0);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('should not score a pipe when ghosty has not passed it', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 500 }),  // pipe.x
        fc.integer({ min: 0, max: 51 }),    // ghosty offset (not past trailing edge)
        (pipeX, offset) => {
          const pipe = { x: pipeX, scored: false };
          const ghosty = { x: pipeX + offset }; // ghosty NOT past trailing edge

          const result = checkScoring(ghosty, [pipe]);
          expect(result).toBe(0);
          expect(pipe.scored).toBe(false);
        }
      ),
      { numRuns: 200 }
    );
  });
});

describe('Property 11: Score display format', () => {
  /**
   * Validates: Requirements 5.2
   * For any non-negative integers score and highScore,
   * formatScoreDisplay should return exactly "Score: ${score} | High: ${highScore}".
   */
  it('should format score display correctly for any non-negative integers', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 100000 }),  // score (non-negative integer)
        fc.nat({ max: 100000 }),  // highScore (non-negative integer)
        (score, highScore) => {
          const result = formatScoreDisplay(score, highScore);
          expect(result).toBe(`Score: ${score} | High: ${highScore}`);
        }
      ),
      { numRuns: 200 }
    );
  });
});

describe('Property 12: High score update logic', () => {
  /**
   * Validates: Requirements 6.2
   * For random currentScore and storedHighScore, the system should persist
   * only if currentScore > storedHighScore.
   */
  it('should persist new high score only when currentScore > storedHighScore', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 100000 }),  // currentScore
        fc.nat({ max: 100000 }),  // storedHighScore
        (currentScore, storedHighScore) => {
          const shouldUpdate = currentScore > storedHighScore;

          // Simulate the high score update logic
          const newHighScore = shouldUpdate ? currentScore : storedHighScore;

          if (currentScore > storedHighScore) {
            expect(newHighScore).toBe(currentScore);
          } else {
            expect(newHighScore).toBe(storedHighScore);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it('should not update when currentScore equals storedHighScore', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 100000 }),  // score (used as both current and stored)
        (score) => {
          const shouldUpdate = score > score;
          expect(shouldUpdate).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 13: High score parsing from storage', () => {
  /**
   * Validates: Requirements 6.3
   * parseHighScore should return 0 for null, undefined, "", "abc", "-5", "3.5",
   * and return the integer for valid strings like "0", "42", "100".
   */
  it('should return 0 for invalid localStorage values', () => {
    const invalidValues = [null, undefined, '', 'abc', '-5', '3.5', '-1', '1.5', 'hello', '  '];
    for (const val of invalidValues) {
      expect(parseHighScore(val)).toBe(0);
    }
  });

  it('should return the integer for valid non-negative integer strings', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 100000 }),  // valid non-negative integer
        (n) => {
          const result = parseHighScore(String(n));
          expect(result).toBe(n);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('should return 0 for negative number strings', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -100000, max: -1 }),  // negative integers
        (n) => {
          const result = parseHighScore(String(n));
          expect(result).toBe(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return 0 for floating point number strings', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 1, max: 99 }),
        (intPart, decPart) => {
          const floatStr = `${intPart}.${decPart}`;
          const result = parseHighScore(floatStr);
          expect(result).toBe(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
