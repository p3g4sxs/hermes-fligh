/**
 * Centralized configuration module for Flappy Kiro.
 *
 * All physics values are stored in px/s (or px/s²) units as defined in
 * game-config.json. At runtime, multiply by delta-time (in seconds) to get
 * per-frame displacement. This ensures consistent behavior across frame rates.
 */
export const CONFIG = {
  // ─── Canvas ───────────────────────────────────────────────
  canvas: {
    width: 400,
    height: 600,
  },

  // ─── Physics (px/s units — multiply by dt in seconds at runtime) ──────
  physics: {
    gravity: 800,                // px/s² — downward acceleration
    flapVelocity: -300,          // px/s — upward impulse on jump
    terminalVelocityDown: 600,   // px/s — max downward speed
    terminalVelocityUp: -400,    // px/s — max upward speed
    deltaTimeCap: 250,           // ms — prevents state corruption on tab switch
  },

  // ─── Ghosty ───────────────────────────────────────────────
  ghosty: {
    startXFraction: 0.25,        // fraction of canvas width for starting X
    spriteSize: 32,              // px — bounding box width & height
    hitboxRadius: 12,            // px — collision circle radius
    invincibilityDuration: 500,  // ms after game start
  },

  // ─── Pillars (speeds in px/s — multiply by dt at runtime) ───
  pipes: {
    gapHeight: 140,              // px — vertical gap between top and bottom
    horizontalSpacing: 350,      // px — distance between consecutive pillar pairs
    minEdgeDistance: 60,         // px — minimum from top/ground for gap center
    baseSpeed: 120,              // px/s at score 0
    speedIncrement: 15,          // px/s increase per 10 points
    maxSpeed: 250,               // px/s cap
    bodyWidth: 52,               // px — width of pillar body
    capHeight: 20,               // px — height of pillar capital
    capOverhang: 6,              // px — overhang beyond body on each side (wider capital)
    bodyColor: '#E8DCC8',        // marble/sandstone color
    capColor: '#C4B59A',         // darker stone for capital
  },

  // ─── Collision Response ───────────────────────────────────
  collision: {
    screenShakeAmplitude: 5,     // px max offset
    screenShakeDuration: 300,    // ms
    flashDuration: 500,          // ms total flash effect
    flashInterval: 80,           // ms between opacity toggles
    tumbleSpeed: 300,            // degrees per second
  },

  // ─── Optimization ────────────────────────────────────────
  optimization: {
    targetFPS: 60,               // target frame rate
    pipePoolSize: 8,             // pre-allocated pipe objects in pool
    particlePoolSize: 30,        // pre-allocated particle objects in pool
    scoreIndicatorPoolSize: 5,   // pre-allocated score indicator objects
  },

  // ─── Scoring ──────────────────────────────────────────────
  scoring: {
    indicatorDriftY: 30,         // px upward drift for "+1" text
    indicatorDuration: 600,      // ms fade-out
    indicatorFontSize: 18,       // px
  },

  // ─── Milestone ────────────────────────────────────────────
  milestone: {
    interval: 1,                 // points between celebrations (every point)
    transitionDuration: 500,     // ms for character variant blend
    backgroundTones: [
      '#87CEEB',  // Mediterranean sky blue — always this color
      '#87CEEB',
      '#87CEEB',
      '#87CEEB',
      '#87CEEB',
      '#87CEEB',
    ],
    variantTints: [
      null,        // default (no tint)
      null,
      null,
      null,
      null,
      null,
    ],
  },

  // ─── Laser ─────────────────────────────────────────────────
  laser: {
    cooldown: 20000,             // ms — 20 seconds to recharge
    beamDuration: 300,           // ms — how long the beam is visible
    destroyRadius: 80,           // px — how much of the pipe is destroyed
  },
  gameOver: {
    inputCooldown: 500,          // ms before restart input accepted
  },

  // ─── Audio ────────────────────────────────────────────────
  audio: {
    bgMusicVolume: 0.25,         // 0-1 (max 30% per requirement)
    sfxVolume: 0.6,              // 0-1
    jumpSrc: 'assets/jump.wav',
    gameOverSrc: 'assets/game_over.wav',
  },

  // ─── Particles (driftY in px/s — multiply by dt at runtime) ─
  particles: {
    emitInterval: 3,             // frames between emissions
    lifetime: 400,               // ms
    initialOpacity: 0.8,
    minRadius: 2,
    maxRadius: 4,
    driftY: 60,                  // px/s downward drift
  },

  // ─── Clouds (speeds in px/s — multiply by dt at runtime) ──
  clouds: {
    layers: {
      foreground: {
        count: 2,                // minimum visible per layer
        widthMin: 80, widthMax: 120,
        opacityMin: 0.6, opacityMax: 0.8,
        speed: 90,               // px/s
      },
      midground: {
        count: 2,
        widthMin: 50, widthMax: 80,
        opacityMin: 0.4, opacityMax: 0.6,
        speed: 60,               // px/s
      },
      background: {
        count: 2,
        widthMin: 30, widthMax: 50,
        opacityMin: 0.2, opacityMax: 0.4,
        speed: 30,               // px/s
      },
    },
    heightFraction: 0.66,        // upper portion of canvas for placement
    cornerRadius: 8,             // px for rounded rect
    initialCount: { min: 3, max: 6 }, // total clouds at startup
  },

  // ─── Ground ───────────────────────────────────────────────
  ground: {
    height: 30,                  // px
    color: '#8B7355',            // stone/marble floor
  },

  // ─── Rendering ────────────────────────────────────────────
  render: {
    backgroundTextureDensity: 200, // number of noise lines
    backgroundTextureOpacity: 0.05,
  },
};
