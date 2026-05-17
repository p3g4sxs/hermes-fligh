/**
 * Input handling module for Flappy Kiro.
 *
 * Binds keyboard, mouse, and touch events and dispatches actions
 * based on the current game phase (start, playing, paused, gameOver).
 */

/**
 * Sets up all input event listeners on the given canvas element.
 *
 * @param {HTMLCanvasElement} canvas - The game canvas to bind events to.
 * @param {object} callbacks - Action callbacks dispatched based on game phase.
 * @param {function} callbacks.getPhase - Returns the current game phase string.
 * @param {function} callbacks.onStart - Called when transitioning from start to playing.
 * @param {function} callbacks.onFlap - Called when the player triggers a flap during playing.
 * @param {function} callbacks.onPause - Called when the player pauses during playing.
 * @param {function} callbacks.onUnpause - Called when the player unpauses during paused.
 * @param {function} callbacks.onRestart - Called when the player restarts from game over.
 * @param {function} callbacks.onLaser - Called when the player fires the laser during playing.
 */
export function setupInput(canvas, callbacks) {
  const { getPhase, onStart, onFlap, onPause, onUnpause, onRestart, onLaser } = callbacks;

  // ─── Keyboard Events ──────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    const phase = getPhase();

    // Pause/unpause toggle (Escape or P)
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (phase === 'playing') {
        onPause();
      } else if (phase === 'paused') {
        onUnpause();
      }
      return;
    }

    // Laser (L or Shift)
    if ((e.code === 'KeyL' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && phase === 'playing') {
      e.preventDefault();
      if (onLaser) onLaser();
      return;
    }

    // Flap/start/restart (Spacebar)
    if (e.code === 'Space') {
      e.preventDefault();
      handleFlapAction(phase, onStart, onFlap, onRestart);
      return;
    }

    // Any other key in gameOver triggers restart
    if (phase === 'gameOver') {
      onRestart();
    }
  });

  // ─── Mouse/Click Events ───────────────────────────────────
  canvas.addEventListener('click', (e) => {
    e.preventDefault();
    const phase = getPhase();
    handleFlapAction(phase, onStart, onFlap, onRestart);
  });

  // ─── Touch Events ─────────────────────────────────────────
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const phase = getPhase();
    handleFlapAction(phase, onStart, onFlap, onRestart);
  }, { passive: false });
}

/**
 * Dispatches the appropriate action for a flap-type input (space, click, tap)
 * based on the current game phase.
 *
 * @param {string} phase - Current game phase.
 * @param {function} onStart - Start callback.
 * @param {function} onFlap - Flap callback.
 * @param {function} onRestart - Restart callback.
 */
function handleFlapAction(phase, onStart, onFlap, onRestart) {
  switch (phase) {
    case 'start':
      onStart();
      break;
    case 'playing':
      onFlap();
      break;
    case 'gameOver':
      onRestart();
      break;
    // 'paused' — flap-type inputs are ignored while paused
    default:
      break;
  }
}
