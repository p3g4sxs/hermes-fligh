/**
 * Parallax cloud layer management module.
 *
 * Manages three depth layers (foreground, midground, background) of clouds
 * that scroll at different speeds to create a parallax effect. Clouds are
 * recycled when they scroll off-screen and new clouds are spawned to maintain
 * minimum counts per layer.
 */
import { CONFIG } from './config.js';

/**
 * Creates a cloud object for the specified layer.
 *
 * @param {string} layer - One of 'foreground', 'midground', or 'background'
 * @param {object} [options] - Optional overrides for initial placement
 * @param {boolean} [options.atRightEdge=false] - If true, place at canvas right edge
 * @returns {object} Cloud object with x, y, width, height, opacity, speed, layer
 */
export function createCloud(layer, options = {}) {
  const layerConfig = CONFIG.clouds.layers[layer];
  const { widthMin, widthMax, opacityMin, opacityMax, speed } = layerConfig;

  const width = widthMin + Math.random() * (widthMax - widthMin);
  const height = width * (0.4 + Math.random() * 0.2); // aspect ratio 0.4 to 0.6
  const opacity = opacityMin + Math.random() * (opacityMax - opacityMin);

  // Playable area height (above ground)
  const playableHeight = CONFIG.canvas.height - CONFIG.ground.height;
  const maxY = playableHeight * CONFIG.clouds.heightFraction;
  const y = Math.random() * maxY;

  let x;
  if (options.atRightEdge) {
    // For recycled/new clouds, place at right edge
    x = CONFIG.canvas.width + Math.random() * 50;
  } else {
    // For initial placement, spread across full canvas width + extra
    x = Math.random() * (CONFIG.canvas.width + width);
  }

  return {
    x,
    y,
    width,
    height,
    opacity,
    speed,
    layer,
  };
}

/**
 * Updates all clouds by scrolling them left at their layer speed.
 * Recycles clouds that have scrolled completely off the left edge.
 *
 * @param {object[]} clouds - Array of cloud objects
 * @param {number} dt - Delta time in seconds
 */
export function updateClouds(clouds, dt) {
  for (let i = 0; i < clouds.length; i++) {
    const cloud = clouds[i];
    cloud.x -= cloud.speed * dt;

    // Recycle cloud if it has scrolled completely off the left edge
    if (cloud.x + cloud.width < 0) {
      recycleCloud(cloud);
    }
  }
}

/**
 * Repositions an off-screen cloud to the right edge with a new random y.
 *
 * @param {object} cloud - The cloud object to recycle
 */
function recycleCloud(cloud) {
  const playableHeight = CONFIG.canvas.height - CONFIG.ground.height;
  const maxY = playableHeight * CONFIG.clouds.heightFraction;

  cloud.x = CONFIG.canvas.width + Math.random() * 50;
  cloud.y = Math.random() * maxY;
}

/**
 * Ensures each layer has at least the minimum number of clouds (count from config).
 * Creates new clouds at the right edge for any layer that is below minimum.
 *
 * @param {object[]} clouds - Array of cloud objects (mutated in place)
 */
export function ensureMinimumClouds(clouds) {
  const layers = Object.keys(CONFIG.clouds.layers);

  for (const layer of layers) {
    const layerConfig = CONFIG.clouds.layers[layer];
    const minCount = layerConfig.count;
    const layerClouds = clouds.filter((c) => c.layer === layer);

    while (layerClouds.length < minCount) {
      const newCloud = createCloud(layer, { atRightEdge: true });
      clouds.push(newCloud);
      layerClouds.push(newCloud);
    }
  }
}
