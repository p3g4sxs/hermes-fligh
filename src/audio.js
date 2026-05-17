/**
 * Audio module for Flappy Kiro.
 *
 * Handles sound loading, Web Audio API synthesis, background music,
 * and volume control. Implements graceful degradation: if AudioContext
 * is unavailable, all functions become silent no-ops.
 *
 * Architecture (from audio-assets.md):
 *   AudioContext
 *   ├── BGMusic GainNode (volume: 0.25)
 *   │   └── OscillatorNode (looping melody)
 *   ├── SFX GainNode (volume: 0.6)
 *   │   ├── Flap AudioBufferSource (jump.wav)
 *   │   ├── Score OscillatorNode (synthesized chime)
 *   │   ├── Collision AudioBufferSource (game_over.wav)
 *   │   └── Milestone OscillatorNode (synthesized arpeggio)
 *   └── Destination (speakers)
 */

import { CONFIG } from './config.js';

// ─── Module State ───────────────────────────────────────────────────────────

let audioCtx = null;
let bgMusicGain = null;
let sfxGain = null;
let jumpBuffer = null;
let gameOverBuffer = null;
let bgMusicSource = null;
let bgMusicStartTime = 0;
let bgMusicOffset = 0;
let bgMusicPlaying = false;
let silentMode = false;
let initialized = false;

// ─── Initialization ─────────────────────────────────────────────────────────

/**
 * Initialize the audio system. Creates AudioContext on first call.
 * Should be called from a user gesture handler to comply with autoplay policy.
 * If AudioContext is unavailable, enables silent mode.
 */
export function initAudio() {
  if (initialized && audioCtx) {
    // Resume if suspended (autoplay policy)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return;
  }

  try {
    const g = typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : {};
    const AudioCtx = g.AudioContext || g.webkitAudioContext;
    if (!AudioCtx) {
      silentMode = true;
      initialized = true;
      return;
    }

    audioCtx = new AudioCtx();

    // Create gain nodes for volume control
    bgMusicGain = audioCtx.createGain();
    bgMusicGain.gain.value = CONFIG.audio.bgMusicVolume;
    bgMusicGain.connect(audioCtx.destination);

    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = CONFIG.audio.sfxVolume;
    sfxGain.connect(audioCtx.destination);

    initialized = true;

    // Resume if suspended
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    // Load .wav files asynchronously
    loadSound(CONFIG.audio.jumpSrc).then(buf => { jumpBuffer = buf; }).catch(() => { jumpBuffer = null; });
    loadSound(CONFIG.audio.gameOverSrc).then(buf => { gameOverBuffer = buf; }).catch(() => { gameOverBuffer = null; });

  } catch (e) {
    silentMode = true;
    initialized = true;
  }
}

// ─── Sound Loading ──────────────────────────────────────────────────────────

/**
 * Load a .wav file and decode it into an AudioBuffer.
 * Returns null on failure.
 */
async function loadSound(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    return audioBuffer;
  } catch (e) {
    return null;
  }
}

// ─── SFX Playback ───────────────────────────────────────────────────────────

/**
 * Play the jump/flap sound. Uses jump.wav if loaded, otherwise
 * synthesizes a short noise burst with high-pass filter (0.1s).
 */
export function playJump() {
  if (silentMode || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    if (jumpBuffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = jumpBuffer;
      source.connect(sfxGain);
      source.start(0);
    } else {
      // Synthesis fallback: short noise burst with high-pass filter, 0.1s decay
      synthesizeJumpFallback();
    }
  } catch (e) {
    // Silent on error
  }
}

/**
 * Synthesis fallback for jump sound: short noise burst with high-pass filter.
 */
function synthesizeJumpFallback() {
  try {
    const duration = 0.1;
    const bufferSize = audioCtx.sampleRate * duration;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = noiseBuffer;

    const highPass = audioCtx.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = 2000;

    const envelope = audioCtx.createGain();
    envelope.gain.setValueAtTime(1, audioCtx.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    source.connect(highPass);
    highPass.connect(envelope);
    envelope.connect(sfxGain);
    source.start(0);
    source.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Silent on error
  }
}

/**
 * Play the game over / collision sound. Uses game_over.wav if loaded,
 * otherwise synthesizes a soft thud (0.3s low-frequency impact).
 */
export function playGameOver() {
  if (silentMode || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    if (gameOverBuffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = gameOverBuffer;
      source.connect(sfxGain);
      source.start(0);
    } else {
      // Synthesis fallback: low-frequency thud
      synthesizeGameOverFallback();
    }
  } catch (e) {
    // Silent on error
  }
}

/**
 * Synthesis fallback for game over: soft low-frequency thud, 0.3s.
 */
function synthesizeGameOverFallback() {
  try {
    const duration = 0.3;
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + duration);

    const envelope = audioCtx.createGain();
    envelope.gain.setValueAtTime(1, audioCtx.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    osc.connect(envelope);
    envelope.connect(sfxGain);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Silent on error
  }
}

/**
 * Play the score chime: C5→E5 sine sweep, 0.2s with exponential decay.
 * Per audio-assets.md: sine wave, frequency sweep from 523Hz to 659Hz.
 */
export function playScore() {
  if (silentMode || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const duration = 0.2;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.linearRampToValueAtTime(659.25, now + duration); // E5

    const envelope = audioCtx.createGain();
    envelope.gain.setValueAtTime(1, now);
    envelope.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.connect(envelope);
    envelope.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration);
  } catch (e) {
    // Silent on error
  }
}

/**
 * Play the milestone celebration arpeggio: C5→E5→G5 square waves
 * staggered 150ms apart, 0.5s total duration.
 * Per audio-assets.md: three square wave oscillators at 523Hz, 659Hz, 784Hz.
 */
export function playMilestone() {
  if (silentMode || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5
    const stagger = 0.15; // 150ms between notes
    const noteDuration = 0.2; // each note decays over 0.2s

    frequencies.forEach((freq, i) => {
      const startTime = now + i * stagger;

      const osc = audioCtx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, startTime);

      const envelope = audioCtx.createGain();
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.setValueAtTime(0.7, startTime);
      envelope.gain.exponentialRampToValueAtTime(0.01, startTime + noteDuration);

      osc.connect(envelope);
      envelope.connect(sfxGain);
      osc.start(startTime);
      osc.stop(startTime + noteDuration);
    });
  } catch (e) {
    // Silent on error
  }
}

// ─── Background Music ───────────────────────────────────────────────────────

/**
 * A simple chiptune melody definition.
 * Each note is [frequency, duration in seconds]. 0 = rest.
 * Uses a pentatonic-ish retro melody that loops every ~10 seconds.
 */
const MELODY_NOTES = [
  // Bar 1
  [523.25, 0.25], [659.25, 0.25], [783.99, 0.25], [659.25, 0.25],
  [523.25, 0.5], [783.99, 0.5],
  // Bar 2
  [659.25, 0.25], [523.25, 0.25], [392.00, 0.25], [523.25, 0.25],
  [659.25, 0.5], [392.00, 0.5],
  // Bar 3
  [783.99, 0.25], [659.25, 0.25], [523.25, 0.25], [659.25, 0.25],
  [783.99, 0.5], [1046.50, 0.5],
  // Bar 4
  [659.25, 0.25], [783.99, 0.25], [523.25, 0.25], [392.00, 0.25],
  [523.25, 0.5], [659.25, 0.5],
  // Bar 5 (variation)
  [392.00, 0.25], [523.25, 0.25], [659.25, 0.25], [783.99, 0.25],
  [1046.50, 0.5], [783.99, 0.5],
  // Bar 6
  [659.25, 0.25], [523.25, 0.25], [392.00, 0.5],
  [523.25, 0.25], [659.25, 0.25], [523.25, 0.5],
];

/**
 * Calculate total melody duration.
 */
function getMelodyDuration() {
  return MELODY_NOTES.reduce((sum, note) => sum + note[1], 0);
}

/**
 * Start background music loop. Creates oscillator-based chiptune melody.
 * Respects bgMusicVolume (25%).
 */
export function startMusic() {
  if (silentMode || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    // Stop any existing music
    stopMusicInternal();

    bgMusicOffset = 0;
    scheduleMelody(0);
    bgMusicPlaying = true;
  } catch (e) {
    // Silent on error
  }
}

/**
 * Schedule the melody from a given offset time.
 */
function scheduleMelody(offset) {
  try {
    const now = audioCtx.currentTime;
    const melodyDuration = getMelodyDuration();

    // Create a gain node for this music instance
    const musicGain = audioCtx.createGain();
    musicGain.gain.value = 1.0;
    musicGain.connect(bgMusicGain);

    // Schedule notes
    let noteTime = now;
    let currentOffset = 0;

    // Skip notes before offset
    let noteIndex = 0;
    let skipped = 0;
    while (noteIndex < MELODY_NOTES.length && skipped + MELODY_NOTES[noteIndex][1] <= offset) {
      skipped += MELODY_NOTES[noteIndex][1];
      noteIndex++;
    }

    // If we're partway through a note, adjust
    if (noteIndex < MELODY_NOTES.length) {
      const remaining = MELODY_NOTES[noteIndex][1] - (offset - skipped);
      if (remaining > 0.01) {
        const [freq, _dur] = MELODY_NOTES[noteIndex];
        if (freq > 0) {
          const osc = audioCtx.createOscillator();
          osc.type = 'square';
          osc.frequency.value = freq;

          const noteEnv = audioCtx.createGain();
          noteEnv.gain.setValueAtTime(0.3, noteTime);
          noteEnv.gain.setValueAtTime(0.3, noteTime + remaining - 0.02);
          noteEnv.gain.linearRampToValueAtTime(0, noteTime + remaining);

          osc.connect(noteEnv);
          noteEnv.connect(musicGain);
          osc.start(noteTime);
          osc.stop(noteTime + remaining);
        }
        noteTime += remaining;
      }
      noteIndex++;
    }

    // Schedule remaining notes
    for (let i = noteIndex; i < MELODY_NOTES.length; i++) {
      const [freq, dur] = MELODY_NOTES[i];
      if (freq > 0) {
        const osc = audioCtx.createOscillator();
        osc.type = (i % 3 === 0) ? 'triangle' : 'square';
        osc.frequency.value = freq;

        const noteEnv = audioCtx.createGain();
        noteEnv.gain.setValueAtTime(0.3, noteTime);
        noteEnv.gain.setValueAtTime(0.3, noteTime + dur - 0.02);
        noteEnv.gain.linearRampToValueAtTime(0, noteTime + dur);

        osc.connect(noteEnv);
        noteEnv.connect(musicGain);
        osc.start(noteTime);
        osc.stop(noteTime + dur);
      }
      noteTime += dur;
    }

    // Store reference for stopping
    bgMusicSource = {
      gain: musicGain,
      endTime: noteTime,
      startedAt: now,
      offset: offset,
    };
    bgMusicStartTime = now;

    // Schedule the next loop
    const timeUntilEnd = noteTime - now;
    bgMusicSource.loopTimeout = setTimeout(() => {
      if (bgMusicPlaying) {
        scheduleMelody(0);
      }
    }, timeUntilEnd * 1000);

  } catch (e) {
    // Silent on error
  }
}

/**
 * Stop background music immediately.
 */
export function stopMusic() {
  if (silentMode || !audioCtx) return;
  stopMusicInternal();
  bgMusicPlaying = false;
  bgMusicOffset = 0;
}

/**
 * Internal stop that disconnects the current music source.
 */
function stopMusicInternal() {
  try {
    if (bgMusicSource) {
      if (bgMusicSource.loopTimeout) {
        clearTimeout(bgMusicSource.loopTimeout);
      }
      if (bgMusicSource.gain) {
        bgMusicSource.gain.gain.setValueAtTime(0, audioCtx.currentTime);
        bgMusicSource.gain.disconnect();
      }
      bgMusicSource = null;
    }
  } catch (e) {
    // Silent on error
  }
}

/**
 * Pause background music. Saves current position for resume.
 */
export function pauseMusic() {
  if (silentMode || !audioCtx || !bgMusicPlaying) return;
  try {
    // Calculate how far into the melody we are
    const elapsed = audioCtx.currentTime - bgMusicStartTime;
    const melodyDuration = getMelodyDuration();
    bgMusicOffset = ((bgMusicSource ? bgMusicSource.offset : 0) + elapsed) % melodyDuration;

    stopMusicInternal();
    bgMusicPlaying = false;
  } catch (e) {
    // Silent on error
  }
}

/**
 * Resume background music from the paused position.
 */
export function resumeMusic() {
  if (silentMode || !audioCtx) return;
  if (bgMusicPlaying) return; // Already playing
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    scheduleMelody(bgMusicOffset);
    bgMusicPlaying = true;
  } catch (e) {
    // Silent on error
  }
}
