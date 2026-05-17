/**
 * Tests for src/audio.js
 *
 * Since the audio module depends on Web Audio API (browser-only),
 * we test with a mocked AudioContext to verify correct behavior.
 * Each test uses vi.resetModules() to get a fresh module instance.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Track calls made to the mock AudioContext
let ctxCalls;

function createMockGainNode() {
  return {
    gain: {
      value: 0,
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
}

function createMockOscillator() {
  return {
    type: '',
    frequency: {
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  };
}

function setupMockAudioContext() {
  ctxCalls = {
    createGain: 0,
    createOscillator: 0,
    createBufferSource: 0,
    resume: 0,
  };

  const mockCtx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    resume: vi.fn(() => { ctxCalls.resume++; return Promise.resolve(); }),
    createGain: vi.fn(() => { ctxCalls.createGain++; return createMockGainNode(); }),
    createOscillator: vi.fn(() => { ctxCalls.createOscillator++; return createMockOscillator(); }),
    createBufferSource: vi.fn(() => {
      ctxCalls.createBufferSource++;
      return { buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    }),
    createBiquadFilter: vi.fn(() => ({
      type: '',
      frequency: { value: 0 },
      connect: vi.fn(),
    })),
    createBuffer: vi.fn((channels, length) => ({
      getChannelData: vi.fn(() => new Float32Array(length)),
    })),
    decodeAudioData: vi.fn().mockResolvedValue({ mock: 'buffer' }),
  };

  return mockCtx;
}

describe('audio module', () => {
  let mockCtx;

  beforeEach(() => {
    vi.resetModules();
    mockCtx = setupMockAudioContext();
    // Use a class-style constructor so `new AudioContext()` works properly
    globalThis.AudioContext = class MockAudioContext {
      constructor() {
        Object.assign(this, mockCtx);
        // Copy method references so they track calls
        this.resume = mockCtx.resume;
        this.createGain = mockCtx.createGain;
        this.createOscillator = mockCtx.createOscillator;
        this.createBufferSource = mockCtx.createBufferSource;
        this.createBiquadFilter = mockCtx.createBiquadFilter;
        this.createBuffer = mockCtx.createBuffer;
        this.decodeAudioData = mockCtx.decodeAudioData;
      }
    };
    globalThis.webkitAudioContext = undefined;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(100)),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete globalThis.AudioContext;
    delete globalThis.webkitAudioContext;
  });

  it('should export all required functions', async () => {
    const audio = await import('../src/audio.js');
    expect(typeof audio.initAudio).toBe('function');
    expect(typeof audio.playJump).toBe('function');
    expect(typeof audio.playGameOver).toBe('function');
    expect(typeof audio.playScore).toBe('function');
    expect(typeof audio.playMilestone).toBe('function');
    expect(typeof audio.startMusic).toBe('function');
    expect(typeof audio.stopMusic).toBe('function');
    expect(typeof audio.pauseMusic).toBe('function');
    expect(typeof audio.resumeMusic).toBe('function');
  });

  it('should enter silent mode when AudioContext is unavailable', async () => {
    delete globalThis.AudioContext;
    delete globalThis.webkitAudioContext;

    const audio = await import('../src/audio.js');
    // Should not throw
    audio.initAudio();
    audio.playJump();
    audio.playGameOver();
    audio.playScore();
    audio.playMilestone();
    audio.startMusic();
    audio.stopMusic();
    audio.pauseMusic();
    audio.resumeMusic();
  });

  it('should enter silent mode when AudioContext constructor throws', async () => {
    globalThis.AudioContext = class { constructor() { throw new Error('Not supported'); } };

    const audio = await import('../src/audio.js');
    audio.initAudio();
    // Should not throw
    audio.playJump();
    audio.playGameOver();
    audio.playScore();
  });

  it('should create AudioContext and gain nodes on initAudio', async () => {
    const audio = await import('../src/audio.js');
    audio.initAudio();

    // createGain called twice (bgMusicGain + sfxGain)
    expect(ctxCalls.createGain).toBe(2);
  });

  it('should resume suspended AudioContext on initAudio', async () => {
    mockCtx.state = 'suspended';
    // Recreate the class with suspended state
    globalThis.AudioContext = class MockAudioContext {
      constructor() {
        Object.assign(this, mockCtx);
        this.resume = mockCtx.resume;
        this.createGain = mockCtx.createGain;
        this.createOscillator = mockCtx.createOscillator;
        this.createBufferSource = mockCtx.createBufferSource;
        this.createBiquadFilter = mockCtx.createBiquadFilter;
        this.createBuffer = mockCtx.createBuffer;
        this.decodeAudioData = mockCtx.decodeAudioData;
      }
    };

    const audio = await import('../src/audio.js');
    audio.initAudio();

    expect(ctxCalls.resume).toBeGreaterThan(0);
  });

  it('should attempt to load jump.wav and game_over.wav on init', async () => {
    const audio = await import('../src/audio.js');
    audio.initAudio();

    // Wait for async loads
    await new Promise(resolve => setTimeout(resolve, 10));

    expect(globalThis.fetch).toHaveBeenCalledWith('assets/jump.wav');
    expect(globalThis.fetch).toHaveBeenCalledWith('assets/game_over.wav');
  });

  it('should handle fetch failure gracefully (null buffer)', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const audio = await import('../src/audio.js');
    audio.initAudio();

    // Wait for async loads to fail
    await new Promise(resolve => setTimeout(resolve, 10));

    // Should not throw when playing with null buffer (uses synthesis fallback)
    audio.playJump();
    audio.playGameOver();
  });

  it('playScore should create oscillator for chime synthesis', async () => {
    const audio = await import('../src/audio.js');
    audio.initAudio();
    audio.playScore();

    // 1 oscillator for the score chime
    expect(ctxCalls.createOscillator).toBe(1);
  });

  it('playMilestone should create 3 oscillators for arpeggio', async () => {
    const audio = await import('../src/audio.js');
    audio.initAudio();
    audio.playMilestone();

    // 3 notes in the arpeggio
    expect(ctxCalls.createOscillator).toBe(3);
  });

  it('stopMusic should not throw when no music is playing', async () => {
    const audio = await import('../src/audio.js');
    audio.initAudio();
    audio.stopMusic();
  });

  it('pauseMusic and resumeMusic should not throw', async () => {
    const audio = await import('../src/audio.js');
    audio.initAudio();
    audio.pauseMusic();
    audio.resumeMusic();
  });

  it('all play functions should be no-ops before initAudio', async () => {
    const audio = await import('../src/audio.js');
    // None of these should throw
    audio.playJump();
    audio.playGameOver();
    audio.playScore();
    audio.playMilestone();
    audio.startMusic();
    audio.stopMusic();
    audio.pauseMusic();
    audio.resumeMusic();
  });
});
