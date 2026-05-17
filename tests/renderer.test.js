/**
 * Tests for the renderer module.
 *
 * Since the renderer primarily draws to a canvas context, these tests verify
 * that the exported functions exist, animation state management works correctly,
 * and the render pipeline executes without errors.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  triggerFlapAnimation,
  triggerDeathAnimation,
  resetAnimation,
  render,
  initRenderer,
} from '../src/renderer.js';
import { createInitialState } from '../src/state.js';
import { CONFIG } from '../src/config.js';

/**
 * Creates a mock canvas 2D context with all methods stubbed.
 */
function createMockCtx() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: '',
    textAlign: '',
    textBaseline: '',
    shadowColor: '',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    shadowBlur: 0,
    lineWidth: 1,
  };
}

describe('renderer', () => {
  describe('animation triggers', () => {
    it('triggerFlapAnimation does not throw', () => {
      expect(() => triggerFlapAnimation()).not.toThrow();
    });

    it('triggerDeathAnimation does not throw', () => {
      expect(() => triggerDeathAnimation()).not.toThrow();
    });

    it('resetAnimation does not throw', () => {
      expect(() => resetAnimation()).not.toThrow();
    });
  });

  describe('render function', () => {
    let ctx;
    let state;

    beforeEach(() => {
      ctx = createMockCtx();
      state = createInitialState();
      resetAnimation();
    });

    it('renders start phase without errors', () => {
      state.phase = 'start';
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders playing phase without errors', () => {
      state.phase = 'playing';
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders paused phase without errors', () => {
      state.phase = 'paused';
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders gameOver phase without errors', () => {
      state.phase = 'gameOver';
      state.gameOverElapsed = 600; // past cooldown
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders with pipes present', () => {
      state.phase = 'playing';
      state.pipes = [
        { x: 200, gapCenterY: 300, scored: false },
        { x: 350, gapCenterY: 250, scored: true },
      ];
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders with particles present', () => {
      state.phase = 'playing';
      state.particles = [
        { x: 100, y: 200, radius: 3, createdAt: performance.now() - 100 },
        { x: 110, y: 210, radius: 2, createdAt: performance.now() - 200 },
      ];
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders with score indicators present', () => {
      state.phase = 'playing';
      state.scoreIndicators = [
        { x: 250, y: 300, createdAt: performance.now() - 200 },
      ];
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders with clouds present', () => {
      state.phase = 'playing';
      state.clouds = [
        { x: 50, y: 30, width: 80, height: 40, opacity: 0.7, speed: 90, layer: 'foreground' },
        { x: 150, y: 60, width: 60, height: 30, opacity: 0.5, speed: 60, layer: 'midground' },
        { x: 250, y: 90, width: 40, height: 20, opacity: 0.3, speed: 30, layer: 'background' },
      ];
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders with screen shake active', () => {
      state.phase = 'playing';
      state.screenShake = {
        active: true,
        amplitude: 5,
        elapsed: 100,
        duration: 300,
      };
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
      expect(ctx.translate).toHaveBeenCalled();
    });

    it('renders with variant tint applied', () => {
      state.phase = 'playing';
      state.ghosty.variantIndex = 1; // Gold tint
      state.ghosty.variantProgress = 1;
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
    });

    it('renders fallback ghosty when sprite not loaded', () => {
      // The sprite is not loaded in test environment, so fallback should render
      state.phase = 'playing';
      expect(() => render(ctx, state, performance.now(), 1 / 60)).not.toThrow();
      // Should draw circles for the fallback (body + 2 eyes)
      expect(ctx.arc).toHaveBeenCalled();
    });

    it('calls save and restore in balanced pairs', () => {
      state.phase = 'playing';
      render(ctx, state, performance.now(), 1 / 60);
      expect(ctx.save.mock.calls.length).toBe(ctx.restore.mock.calls.length);
    });
  });

  describe('game over screen', () => {
    let ctx;
    let state;

    beforeEach(() => {
      ctx = createMockCtx();
      state = createInitialState();
      state.phase = 'gameOver';
      resetAnimation();
    });

    it('shows restart prompt after cooldown', () => {
      state.gameOverElapsed = CONFIG.gameOver.inputCooldown + 100;
      render(ctx, state, performance.now(), 1 / 60);
      // Should have rendered "Press any key to restart" text
      const textCalls = ctx.fillText.mock.calls.map(c => c[0]);
      expect(textCalls.some(t => t.includes('restart'))).toBe(true);
    });

    it('does not show restart prompt before cooldown', () => {
      state.gameOverElapsed = 100; // before cooldown
      render(ctx, state, performance.now(), 1 / 60);
      const textCalls = ctx.fillText.mock.calls.map(c => c[0]);
      expect(textCalls.some(t => t.includes('restart'))).toBe(false);
    });

    it('shows NEW HIGH badge when score equals high score', () => {
      state.score = 50;
      state.highScore = 50;
      state.gameOverElapsed = 600;
      render(ctx, state, performance.now(), 1 / 60);
      const textCalls = ctx.fillText.mock.calls.map(c => c[0]);
      expect(textCalls.some(t => t.includes('NEW HIGH'))).toBe(true);
    });
  });
});
