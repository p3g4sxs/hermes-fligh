import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  checkMilestone,
  getMilestoneColor,
  getVariantTint,
  updateVariantTransition,
} from '../src/milestone.js';
import { CONFIG } from '../src/config.js';

/**
 * Property 14: Milestone trigger and cycling
 *
 * For any positive multiple of 100 (100, 200, ..., up to 2000), checkMilestone
 * should trigger (return true) when milestoneIndex < score/100. After triggering,
 * milestoneIndex should equal score/100. getMilestoneColor and getVariantTint
 * should wrap correctly using modulo.
 *
 * **Validates: Requirements 7.1, 7.4, 14.2, 14.5**
 */
describe('Property 14: Milestone trigger and cycling', () => {
  it('checkMilestone triggers at multiples of 100 when milestoneIndex < score/interval', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }), // milestone number (1 = score 100, 2 = score 200, etc.)
        (milestoneNum) => {
          const score = milestoneNum * CONFIG.milestone.interval;
          const state = {
            milestoneIndex: milestoneNum - 1, // one behind, so it should trigger
            ghosty: {
              variantIndex: 0,
              variantProgress: 1,
              prevVariantIndex: 0,
            },
          };

          const triggered = checkMilestone(score, state);

          // Should trigger
          expect(triggered).toBe(true);
          // milestoneIndex should advance to score / interval
          expect(state.milestoneIndex).toBe(milestoneNum);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('checkMilestone does NOT trigger when milestoneIndex already equals score/interval', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }),
        (milestoneNum) => {
          const score = milestoneNum * CONFIG.milestone.interval;
          const state = {
            milestoneIndex: milestoneNum, // already at this milestone
            ghosty: {
              variantIndex: 0,
              variantProgress: 1,
              prevVariantIndex: 0,
            },
          };

          const triggered = checkMilestone(score, state);

          // Should NOT trigger (already triggered for this threshold)
          expect(triggered).toBe(false);
          // milestoneIndex should remain unchanged
          expect(state.milestoneIndex).toBe(milestoneNum);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('checkMilestone does NOT trigger for non-multiples of 100', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1999 }).filter(
          (s) => s % CONFIG.milestone.interval !== 0
        ),
        (score) => {
          const state = {
            milestoneIndex: 0,
            ghosty: {
              variantIndex: 0,
              variantProgress: 1,
              prevVariantIndex: 0,
            },
          };

          const triggered = checkMilestone(score, state);

          expect(triggered).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('getMilestoneColor wraps correctly using modulo over backgroundTones', () => {
    const tones = CONFIG.milestone.backgroundTones;

    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 50 }),
        (index) => {
          const color = getMilestoneColor(index);
          const expected = tones[index % tones.length];
          expect(color).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('getVariantTint wraps correctly using modulo over variantTints', () => {
    const tints = CONFIG.milestone.variantTints;

    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 50 }),
        (index) => {
          const tint = getVariantTint(index);
          const expected = tints[index % tints.length];
          expect(tint).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('after triggering, variantIndex wraps correctly through variantTints', () => {
    const tints = CONFIG.milestone.variantTints;

    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }),
        (milestoneNum) => {
          const score = milestoneNum * CONFIG.milestone.interval;
          const state = {
            milestoneIndex: milestoneNum - 1,
            ghosty: {
              variantIndex: (milestoneNum - 1) % tints.length,
              variantProgress: 1,
              prevVariantIndex: 0,
            },
          };

          checkMilestone(score, state);

          // variantIndex should wrap using modulo
          expect(state.ghosty.variantIndex).toBe(milestoneNum % tints.length);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property 23: Character variant transition interpolation
 *
 * For any elapsed time t in [0, transitionDuration], after calling
 * updateVariantTransition with dt = t/1000 (seconds), variantProgress should
 * equal t / 500 clamped to [0, 1]. Test with multiple dt steps that sum to
 * various totals.
 *
 * **Validates: Requirements 14.4**
 */
describe('Property 23: Character variant transition interpolation', () => {
  it('single step: variantProgress equals elapsed / transitionDuration clamped to [0, 1]', () => {
    const duration = CONFIG.milestone.transitionDuration; // 500ms

    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1000 }), // elapsed time in ms
        (elapsedMs) => {
          const state = {
            ghosty: {
              variantProgress: 0,
            },
          };

          const dtSeconds = elapsedMs / 1000;
          updateVariantTransition(state, dtSeconds);

          const expected = Math.min(elapsedMs / duration, 1);
          expect(state.ghosty.variantProgress).toBeCloseTo(expected, 10);
          // Must be clamped to [0, 1]
          expect(state.ghosty.variantProgress).toBeGreaterThanOrEqual(0);
          expect(state.ghosty.variantProgress).toBeLessThanOrEqual(1);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('multiple steps: cumulative variantProgress equals sum of dt / durationSeconds clamped to [0, 1]', () => {
    const duration = CONFIG.milestone.transitionDuration; // 500ms
    const durationSeconds = duration / 1000;

    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 200 }), { minLength: 2, maxLength: 10 }), // array of dt steps in ms
        (stepsMs) => {
          const state = {
            ghosty: {
              variantProgress: 0,
            },
          };

          let totalElapsed = 0;
          for (const stepMs of stepsMs) {
            const dtSeconds = stepMs / 1000;
            totalElapsed += stepMs;
            updateVariantTransition(state, dtSeconds);
          }

          const expected = Math.min(totalElapsed / duration, 1);
          expect(state.ghosty.variantProgress).toBeCloseTo(expected, 10);
          // Must be clamped to [0, 1]
          expect(state.ghosty.variantProgress).toBeGreaterThanOrEqual(0);
          expect(state.ghosty.variantProgress).toBeLessThanOrEqual(1);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('variantProgress does not advance beyond 1 once transition is complete', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 501, max: 2000 }), // elapsed time beyond transition duration
        (elapsedMs) => {
          const state = {
            ghosty: {
              variantProgress: 1, // already complete
            },
          };

          const dtSeconds = elapsedMs / 1000;
          updateVariantTransition(state, dtSeconds);

          // Should remain at 1
          expect(state.ghosty.variantProgress).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('variantProgress is linear: doubling dt doubles progress (within duration)', () => {
    const duration = CONFIG.milestone.transitionDuration; // 500ms

    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 200 }), // base dt in ms (keep small so 2x stays within duration)
        (baseDtMs) => {
          // Single step
          const state1 = { ghosty: { variantProgress: 0 } };
          updateVariantTransition(state1, baseDtMs / 1000);

          // Double step
          const state2 = { ghosty: { variantProgress: 0 } };
          updateVariantTransition(state2, (baseDtMs * 2) / 1000);

          // Progress should be proportional (2x dt = 2x progress) when within bounds
          const progress1 = state1.ghosty.variantProgress;
          const progress2 = state2.ghosty.variantProgress;

          if (baseDtMs * 2 <= duration) {
            expect(progress2).toBeCloseTo(progress1 * 2, 10);
          } else {
            // If 2x exceeds duration, progress2 should be clamped to 1
            expect(progress2).toBe(1);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
