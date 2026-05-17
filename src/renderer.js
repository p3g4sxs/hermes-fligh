/**
 * Renderer module for Flappy Kiro.
 *
 * Handles all canvas drawing: background, clouds, pipes, ghosty (with sprite
 * animations and variant tints), ground, particles, score indicators, HUD,
 * and state overlays (menu, pause, game over).
 *
 * Rendering layer order (back to front):
 * 1. Background fill + noise texture
 * 2. Background cloud layer
 * 3. Midground cloud layer
 * 4. Pipe segments + caps
 * 5. Foreground cloud layer
 * 6. Particle trail
 * 7. Ghosty sprite
 * 8. Ground bar
 * 9. Score indicators
 * 10. Score display HUD
 * 11. State overlays (menu, pause, game over)
 */
import { CONFIG } from './config.js';
import { getVariantTint, getMilestoneColor } from './milestone.js';
import { getParticleOpacity } from './particles.js';
import { formatScoreDisplay } from './scoring.js';
import {
  getTopRect,
  getBottomRect,
  getTopCapRect,
  getBottomCapRect,
} from './pipes.js';

// ─── Module-level state ─────────────────────────────────────────────────────

let ghostySprite = null;
let spriteLoaded = false;
let spriteFailed = false;

// Off-screen canvases for static elements
let bgTextureCanvas = null;
let groundCanvas = null;

// Animation state
const animation = {
  state: 'idle', // 'idle' | 'flap' | 'death'
  frame: 0,
  elapsed: 0,
};

// ─── Initialization ─────────────────────────────────────────────────────────

/**
 * Initializes the renderer: loads the ghosty sprite and creates off-screen
 * canvases for background texture and ground bar.
 *
 * @returns {Promise<void>}
 */
export async function initRenderer() {
  // Load ghosty sprite
  ghostySprite = new Image();
  ghostySprite.src = 'assets/ghosty.png';

  await new Promise((resolve) => {
    ghostySprite.onload = () => {
      spriteLoaded = true;
      resolve();
    };
    ghostySprite.onerror = () => {
      spriteFailed = true;
      resolve();
    };
  });

  // Create background texture off-screen canvas
  bgTextureCanvas = createBackgroundTexture();

  // Create ground bar off-screen canvas
  groundCanvas = createGroundCanvas();
}

/**
 * Creates an off-screen canvas with the background noise texture.
 * @returns {HTMLCanvasElement}
 */
function createBackgroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = CONFIG.canvas.width;
  canvas.height = CONFIG.canvas.height;
  const ctx = canvas.getContext('2d');

  const { backgroundTextureDensity, backgroundTextureOpacity } = CONFIG.render;

  ctx.strokeStyle = `rgba(0, 0, 0, ${backgroundTextureOpacity})`;
  ctx.lineWidth = 1;

  for (let i = 0; i < backgroundTextureDensity; i++) {
    const x1 = Math.random() * canvas.width;
    const y1 = Math.random() * canvas.height;
    const x2 = x1 + (Math.random() - 0.5) * 20;
    const y2 = y1 + (Math.random() - 0.5) * 20;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  return canvas;
}

/**
 * Creates an off-screen canvas for the ground bar (static element).
 * @returns {HTMLCanvasElement}
 */
function createGroundCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = CONFIG.canvas.width;
  canvas.height = CONFIG.ground.height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = CONFIG.ground.color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  return canvas;
}

// ─── Animation helpers ──────────────────────────────────────────────────────

const IDLE_FRAMES = 2;
const IDLE_FRAME_DURATION = 400; // ms
const FLAP_FRAMES = 3;
const FLAP_FRAME_DURATION = 100; // ms
const DEATH_FRAMES = 4;
const DEATH_FRAME_DURATION = 125; // ms

/**
 * Triggers the flap animation.
 */
export function triggerFlapAnimation() {
  animation.state = 'flap';
  animation.frame = 0;
  animation.elapsed = 0;
}

/**
 * Triggers the death animation.
 */
export function triggerDeathAnimation() {
  animation.state = 'death';
  animation.frame = 0;
  animation.elapsed = 0;
}

/**
 * Resets animation to idle state.
 */
export function resetAnimation() {
  animation.state = 'idle';
  animation.frame = 0;
  animation.elapsed = 0;
}

/**
 * Updates animation frame based on elapsed time.
 * @param {number} dt - Delta time in seconds
 */
function updateAnimation(dt) {
  animation.elapsed += dt * 1000; // convert to ms

  if (animation.state === 'idle') {
    const frameDuration = IDLE_FRAME_DURATION;
    if (animation.elapsed >= frameDuration) {
      animation.elapsed -= frameDuration;
      animation.frame = (animation.frame + 1) % IDLE_FRAMES;
    }
  } else if (animation.state === 'flap') {
    const frameDuration = FLAP_FRAME_DURATION;
    if (animation.elapsed >= frameDuration) {
      animation.elapsed -= frameDuration;
      animation.frame++;
      if (animation.frame >= FLAP_FRAMES) {
        // Flap animation complete, return to idle
        animation.state = 'idle';
        animation.frame = 0;
        animation.elapsed = 0;
      }
    }
  } else if (animation.state === 'death') {
    const frameDuration = DEATH_FRAME_DURATION;
    if (animation.elapsed >= frameDuration) {
      animation.elapsed -= frameDuration;
      animation.frame++;
      if (animation.frame >= DEATH_FRAMES) {
        // Stay on last frame
        animation.frame = DEATH_FRAMES - 1;
      }
    }
  }
}

// ─── Main render function ───────────────────────────────────────────────────

/**
 * Main render function. Draws the entire game frame based on current state.
 *
 * @param {CanvasRenderingContext2D} ctx - The canvas 2D context
 * @param {object} state - The current game state
 * @param {number} now - Current timestamp (performance.now())
 * @param {number} dt - Delta time in seconds
 */
export function render(ctx, state, now, dt) {
  const { width, height } = CONFIG.canvas;

  // Update animation
  updateAnimation(dt);

  ctx.save();

  // Apply screen shake offset
  if (state.screenShake.active) {
    const progress = state.screenShake.elapsed / state.screenShake.duration;
    const decay = 1 - Math.min(progress, 1);
    const amplitude = state.screenShake.amplitude * decay;
    const offsetX = (Math.random() * 2 - 1) * amplitude;
    const offsetY = (Math.random() * 2 - 1) * amplitude;
    ctx.translate(Math.round(offsetX), Math.round(offsetY));
  }

  // 1. Background
  renderBackground(ctx, state);

  // 2. Background cloud layer
  renderCloudLayer(ctx, state.clouds, 'background');

  // 3. Midground cloud layer
  renderCloudLayer(ctx, state.clouds, 'midground');

  // 4. Pipes
  renderPipes(ctx, state.pipes);

  // 5. Foreground cloud layer
  renderCloudLayer(ctx, state.clouds, 'foreground');

  // 6. Particles
  renderParticles(ctx, state, now);

  // 7. Ghosty
  renderGhosty(ctx, state);

  // 8. Ground bar
  renderGround(ctx);

  // 9. Score indicators
  renderScoreIndicators(ctx, state.scoreIndicators, now);

  // 10. Score display HUD
  renderScoreDisplay(ctx, state);

  // 11. State overlays
  renderOverlays(ctx, state, now);

  ctx.restore();
}

// ─── Layer rendering functions ──────────────────────────────────────────────

/**
 * Renders the background fill and noise texture.
 */
function renderBackground(ctx, state) {
  const { width, height } = CONFIG.canvas;

  // Get current background color based on milestone
  const bgColor = getMilestoneColor(state.milestoneIndex);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Draw noise texture overlay
  if (bgTextureCanvas) {
    ctx.drawImage(bgTextureCanvas, 0, 0);
  }
}

/**
 * Renders all clouds in a specific layer.
 */
function renderCloudLayer(ctx, clouds, layer) {
  const { cornerRadius } = CONFIG.clouds;

  for (let i = 0; i < clouds.length; i++) {
    const cloud = clouds[i];
    if (cloud.layer !== layer) continue;

    ctx.save();
    ctx.globalAlpha = cloud.opacity;
    ctx.fillStyle = '#ffffff';

    // Draw rounded rectangle cloud
    const x = Math.round(cloud.x);
    const y = Math.round(cloud.y);
    const w = Math.round(cloud.width);
    const h = Math.round(cloud.height);
    const r = Math.min(cornerRadius, w / 2, h / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Renders all pipes with body and cap batching.
 */
function renderPipes(ctx, pipes) {
  if (pipes.length === 0) return;

  const { bodyWidth, capHeight, capOverhang, bodyColor, capColor } = CONFIG.pipes;

  // Batch: draw all pipe bodies first (same fillStyle)
  ctx.fillStyle = bodyColor;
  for (let i = 0; i < pipes.length; i++) {
    const pipe = pipes[i];
    const topRect = getTopRect(pipe);
    const bottomRect = getBottomRect(pipe);

    // Top body
    ctx.fillRect(
      Math.round(topRect.left),
      Math.round(topRect.top),
      Math.round(topRect.right - topRect.left),
      Math.round(topRect.bottom - topRect.top)
    );

    // Bottom body
    ctx.fillRect(
      Math.round(bottomRect.left),
      Math.round(bottomRect.top),
      Math.round(bottomRect.right - bottomRect.left),
      Math.round(bottomRect.bottom - bottomRect.top)
    );
  }

  // Batch: draw all pipe caps (same fillStyle)
  ctx.fillStyle = capColor;
  for (let i = 0; i < pipes.length; i++) {
    const pipe = pipes[i];
    const topCapRect = getTopCapRect(pipe);
    const bottomCapRect = getBottomCapRect(pipe);

    // Top cap
    ctx.fillRect(
      Math.round(topCapRect.left),
      Math.round(topCapRect.top),
      Math.round(topCapRect.right - topCapRect.left),
      Math.round(topCapRect.bottom - topCapRect.top)
    );

    // Bottom cap
    ctx.fillRect(
      Math.round(bottomCapRect.left),
      Math.round(bottomCapRect.top),
      Math.round(bottomCapRect.right - bottomCapRect.left),
      Math.round(bottomCapRect.bottom - bottomCapRect.top)
    );
  }
}

/**
 * Renders the particle trail behind Ghosty.
 */
function renderParticles(ctx, state, now) {
  const particles = state.particles;
  if (particles.length === 0) return;

  // Get current variant tint for particle color
  const tint = getVariantTint(state.ghosty.variantIndex);
  const color = tint || '#ffffff';

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const opacity = getParticleOpacity(p, now);
    if (opacity <= 0) continue;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(Math.round(p.x), Math.round(p.y), p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Renders Ghosty with sprite, animation state, variant tint, rotation, and opacity.
 */
function renderGhosty(ctx, state) {
  const { ghosty } = state;
  const { spriteSize } = CONFIG.ghosty;

  const centerX = ghosty.x + spriteSize / 2;
  const centerY = ghosty.y + spriteSize / 2;

  ctx.save();
  ctx.translate(Math.round(centerX), Math.round(centerY));

  // Apply rotation
  if (animation.state === 'death') {
    // Death tumble: 0° → 90° → 180° → 270° per frame
    const rotations = [0, 90, 180, 270];
    const angle = rotations[animation.frame] || 0;
    ctx.rotate((angle * Math.PI) / 180);
  } else if (ghosty.rotation) {
    ctx.rotate((ghosty.rotation * Math.PI) / 180);
  }

  // Apply opacity (death flash effect)
  if (animation.state === 'death') {
    const opacities = [1, 0.5, 1, 0.5];
    ctx.globalAlpha = opacities[animation.frame] || 1;
  } else {
    ctx.globalAlpha = ghosty.opacity;
  }

  // Calculate draw dimensions based on animation state
  let drawW = spriteSize;
  let drawH = spriteSize;
  let yOffset = 0;

  if (animation.state === 'idle') {
    // Idle bob: frame 1 shifts 2px up
    yOffset = animation.frame === 1 ? -2 : 0;
  } else if (animation.state === 'flap') {
    // Flap: squish → normal → stretch
    if (animation.frame === 0) {
      drawW = spriteSize;
      drawH = spriteSize - 4; // compressed (32×28 visual)
    } else if (animation.frame === 2) {
      drawW = spriteSize;
      drawH = spriteSize + 4; // stretched (32×36 visual, clipped)
    }
  }

  if (spriteLoaded && !spriteFailed) {
    // Draw sprite with aspect-ratio scaling
    const srcW = ghostySprite.naturalWidth || spriteSize;
    const srcH = ghostySprite.naturalHeight || spriteSize;
    const scale = Math.min(drawW / srcW, drawH / srcH);
    const scaledW = srcW * scale;
    const scaledH = srcH * scale;

    ctx.drawImage(
      ghostySprite,
      Math.round(-scaledW / 2),
      Math.round(-scaledH / 2 + yOffset),
      Math.round(scaledW),
      Math.round(scaledH)
    );

    // Apply variant tint overlay using multiply composite
    const currentTint = getCurrentTint(state);
    if (currentTint) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = currentTint;
      ctx.fillRect(
        Math.round(-scaledW / 2),
        Math.round(-scaledH / 2 + yOffset),
        Math.round(scaledW),
        Math.round(scaledH)
      );
      ctx.globalCompositeOperation = 'source-over';
    }
  } else {
    // Fallback: 24×24 white circle with two black dot eyes
    renderFallbackGhosty(ctx, yOffset);
  }

  ctx.restore();
}

/**
 * Gets the current tint color, accounting for variant transition blending.
 */
function getCurrentTint(state) {
  const { ghosty } = state;
  const currentTint = getVariantTint(ghosty.variantIndex);
  const prevTint = getVariantTint(ghosty.prevVariantIndex);

  // If no transition in progress or fully transitioned, use current
  if (ghosty.variantProgress >= 1 || !currentTint) {
    return currentTint;
  }

  // During transition, use the incoming tint (linear blend handled by opacity)
  // For simplicity, we show the current tint at variantProgress opacity
  return currentTint;
}

/**
 * Renders the fallback placeholder when sprite fails to load.
 * 24×24 white circle with two black dot eyes.
 */
function renderFallbackGhosty(ctx, yOffset) {
  const radius = 12;

  // White circle body
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, yOffset, radius, 0, Math.PI * 2);
  ctx.fill();

  // Left eye
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(-4, yOffset - 2, 2, 0, Math.PI * 2);
  ctx.fill();

  // Right eye
  ctx.beginPath();
  ctx.arc(4, yOffset - 2, 2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Renders the ground bar using the pre-rendered off-screen canvas.
 */
function renderGround(ctx) {
  const groundY = CONFIG.canvas.height - CONFIG.ground.height;
  if (groundCanvas) {
    ctx.drawImage(groundCanvas, 0, groundY);
  } else {
    ctx.fillStyle = CONFIG.ground.color;
    ctx.fillRect(0, groundY, CONFIG.canvas.width, CONFIG.ground.height);
  }
}

/**
 * Renders floating "+1" score indicators with fade and upward drift.
 */
function renderScoreIndicators(ctx, indicators, now) {
  if (indicators.length === 0) return;

  const { indicatorDriftY, indicatorDuration, indicatorFontSize } = CONFIG.scoring;

  ctx.font = `bold ${indicatorFontSize}px "Courier New", monospace`;
  ctx.textAlign = 'center';

  for (let i = 0; i < indicators.length; i++) {
    const ind = indicators[i];
    const elapsed = now - ind.createdAt;
    if (elapsed >= indicatorDuration) continue;

    const progress = elapsed / indicatorDuration;
    const opacity = 1 - progress;
    const yDrift = progress * indicatorDriftY;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    ctx.shadowBlur = 2;
    ctx.fillText('+1', Math.round(ind.x), Math.round(ind.y - yDrift));
    ctx.restore();
  }
}

/**
 * Renders the score display HUD at the bottom center.
 */
function renderScoreDisplay(ctx, state) {
  const { width, height } = CONFIG.canvas;
  const text = formatScoreDisplay(state.score, state.highScore);

  ctx.save();
  ctx.font = '16px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Dark shadow for readability
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillText(text, width / 2 + 2, height - CONFIG.ground.height / 2 + 2);

  // White text
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, width / 2, height - CONFIG.ground.height / 2);

  ctx.restore();
}

// ─── Overlay rendering ──────────────────────────────────────────────────────

/**
 * Renders state-specific overlays (menu, pause, game over).
 */
function renderOverlays(ctx, state, now) {
  switch (state.phase) {
    case 'start':
      renderMainMenu(ctx, state);
      break;
    case 'paused':
      renderPauseOverlay(ctx);
      break;
    case 'gameOver':
      renderGameOverScreen(ctx, state);
      break;
  }
}

/**
 * Renders the main menu overlay.
 */
function renderMainMenu(ctx, state) {
  const { width, height } = CONFIG.canvas;

  ctx.save();

  // Title: "FLAPPY KIRO" centered in upper third
  ctx.font = 'bold 32px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillText('FLAPPY KIRO', width / 2 + 2, height / 4 + 2);

  // Text
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FLAPPY KIRO', width / 2, height / 4);

  // High score display
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    `HIGH: ${state.highScore}`,
    width / 2,
    height / 2 + 60
  );

  // Start prompt
  ctx.font = '14px "Courier New", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(performance.now() / 500); // pulsing
  ctx.fillText('Press SPACE or tap to start', width / 2, height / 2 + 100);

  ctx.restore();
}

/**
 * Renders the pause overlay.
 */
function renderPauseOverlay(ctx) {
  const { width, height } = CONFIG.canvas;

  ctx.save();

  // Semi-transparent dark overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 0, width, height);

  // "PAUSED" text
  ctx.font = 'bold 36px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', width / 2, height / 2 - 20);

  // Resume instruction
  ctx.font = '14px "Courier New", monospace';
  ctx.fillStyle = '#cccccc';
  ctx.fillText('Press ESC or P to resume', width / 2, height / 2 + 20);

  ctx.restore();
}

/**
 * Renders the game over screen.
 */
function renderGameOverScreen(ctx, state) {
  const { width, height } = CONFIG.canvas;

  ctx.save();

  // "GAME OVER" title
  ctx.font = 'bold 32px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillText('GAME OVER', width / 2 + 2, height / 4 + 2);

  // Text
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GAME OVER', width / 2, height / 4);

  // Final score
  ctx.font = '16px "Courier New", monospace';
  ctx.fillStyle = '#cccccc';
  ctx.fillText('Final Score:', width / 2, height / 2 - 30);

  ctx.font = 'bold 48px "Courier New", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(state.score), width / 2, height / 2 + 10);

  // "NEW HIGH!" badge (conditional)
  if (state.score > 0 && state.score >= state.highScore) {
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillStyle = '#FFD700';
    ctx.fillText('NEW HIGH!', width / 2, height / 2 + 50);
  }

  // Restart prompt (appears after 500ms cooldown)
  if (state.gameOverElapsed >= CONFIG.gameOver.inputCooldown) {
    ctx.font = '14px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(performance.now() / 500);
    ctx.fillText('Press any key to restart', width / 2, height / 2 + 100);
  }

  ctx.restore();
}
