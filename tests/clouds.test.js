/**
 * Property-based tests for the cloud system (Properties 20-22).
 *
 * Validates: Requirements 13.2, 13.3, 13.4, 13.5, 13.7
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { createCloud, updateClouds, ensureMinimumClouds } from '../src/clouds.js';
import { CONFIG } from '../src/config.js';

/**
 * Property 20: Cloud layer properties invariant
 *
 * For each layer, createCloud(layer) should produce a cloud with:
 * - width in [widthMin, widthMax]
 * - opacity in [opacityMin, opacityMax]
 * - speed === layerConfig.speed
 *
 * **Validates: Requirements 13.2, 13.3, 13.4**
 */
describe('Property 20: Cloud layer properties invariant', () => {
  const layerArb = fc.constantFrom('foreground', 'midground', 'background');

  it('createCloud produces clouds with width, opacity, and speed within layer-defined ranges', () => {
    fc.assert(
      fc.property(layerArb, (layer) => {
        const layerConfig = CONFIG.clouds.layers[layer];
        const cloud = createCloud(layer);

        // Width must be within [widthMin, widthMax]
        expect(cloud.width).toBeGreaterThanOrEqual(layerConfig.widthMin);
        expect(cloud.width).toBeLessThanOrEqual(layerConfig.widthMax);

        // Opacity must be within [opacityMin, opacityMax]
        expect(cloud.opacity).toBeGreaterThanOrEqual(layerConfig.opacityMin);
        expect(cloud.opacity).toBeLessThanOrEqual(layerConfig.opacityMax);

        // Speed must exactly match layer speed
        expect(cloud.speed).toBe(layerConfig.speed);

        // Layer property must match
        expect(cloud.layer).toBe(layer);
      }),
      { numRuns: 200 }
    );
  });
});

/**
 * Property 21: Cloud recycling positions
 *
 * Place a cloud at x = -200 (off-screen left). After updateClouds, it should
 * be recycled to x >= canvas.width (400) with y in [0, (600-30)*0.66] = [0, 376.2].
 *
 * **Validates: Requirements 13.5**
 */
describe('Property 21: Cloud recycling positions', () => {
  const layerArb = fc.constantFrom('foreground', 'midground', 'background');
  // dt arbitrary positive value (in seconds) — large enough to ensure cloud moves off-screen
  const dtArb = fc.double({ min: 0.001, max: 2.0, noNaN: true });

  it('clouds that scroll off-screen left are recycled to right edge with valid y', () => {
    fc.assert(
      fc.property(layerArb, dtArb, (layer, dt) => {
        const cloud = createCloud(layer);

        // Force cloud to be off-screen left (x + width < 0)
        cloud.x = -200;
        cloud.width = 50; // ensure x + width = -150 < 0

        const clouds = [cloud];
        updateClouds(clouds, dt);

        // After update, the cloud should have been recycled
        // Recycled cloud x should be >= canvas.width
        expect(cloud.x).toBeGreaterThanOrEqual(CONFIG.canvas.width);

        // y should be within [0, (canvasHeight - groundHeight) * heightFraction]
        const maxY = (CONFIG.canvas.height - CONFIG.ground.height) * CONFIG.clouds.heightFraction;
        expect(cloud.y).toBeGreaterThanOrEqual(0);
        expect(cloud.y).toBeLessThanOrEqual(maxY);
      }),
      { numRuns: 200 }
    );
  });
});

/**
 * Property 22: Minimum cloud count per layer
 *
 * Start with empty clouds array. After ensureMinimumClouds, each layer should
 * have at least 2 clouds.
 *
 * **Validates: Requirements 13.7**
 */
describe('Property 22: Minimum cloud count per layer', () => {
  it('ensureMinimumClouds guarantees at least 2 clouds per layer from empty state', () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const clouds = [];
        ensureMinimumClouds(clouds);

        const layers = Object.keys(CONFIG.clouds.layers);
        for (const layer of layers) {
          const layerClouds = clouds.filter((c) => c.layer === layer);
          const minCount = CONFIG.clouds.layers[layer].count;
          expect(layerClouds.length).toBeGreaterThanOrEqual(minCount);
          expect(layerClouds.length).toBeGreaterThanOrEqual(2);
        }
      }),
      { numRuns: 100 }
    );
  });

  it('ensureMinimumClouds maintains minimum count even when some clouds exist', () => {
    const layerArb = fc.constantFrom('foreground', 'midground', 'background');
    const countArb = fc.integer({ min: 0, max: 1 });

    fc.assert(
      fc.property(layerArb, countArb, (targetLayer, existingCount) => {
        // Start with some clouds in one layer (below minimum)
        const clouds = [];
        for (let i = 0; i < existingCount; i++) {
          clouds.push(createCloud(targetLayer));
        }

        ensureMinimumClouds(clouds);

        // Every layer should have at least 2 clouds
        const layers = Object.keys(CONFIG.clouds.layers);
        for (const layer of layers) {
          const layerClouds = clouds.filter((c) => c.layer === layer);
          expect(layerClouds.length).toBeGreaterThanOrEqual(2);
        }
      }),
      { numRuns: 100 }
    );
  });
});
