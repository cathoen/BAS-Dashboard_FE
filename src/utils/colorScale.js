/**
 * Utility functions for converting numeric values to colors (RGBA arrays).
 * Supports continuous gradients and legend helper utilities.
 */

/**
 * Linear interpolation between two numbers.
 */
function lerp(a, b, t) {
   return a + (b - a) * t;
}

/**
 * Clamp a value between 0 and 1.
 */
function clamp(value) {
   return Math.max(0, Math.min(1, value));
}

/**
 * Map a normalized value [0–1] to a color gradient.
 * You can modify the start/end colors to match your palette.
 *
 * Example: blue → red gradient
 */

function interpolateColor(t) {
   t = clamp(t);
   const colors = [
      [0, 50, 0], // Very dark green (low values)
      [28, 100, 28], // Dark green
      [76, 158, 100], // Medium green (main)
      [120, 200, 120], // Light green
      [180, 255, 180], // Bright but soft green (high values)
   ];

   const n = colors.length - 1;
   const idx = Math.min(Math.floor(t * n), n - 1);
   const localT = (t - idx / n) * n;

   const [r1, g1, b1] = colors[idx];
   const [r2, g2, b2] = colors[idx + 1];

   const r = Math.round(lerp(r1, r2, localT));
   const g = Math.round(lerp(g1, g2, localT));
   const b = Math.round(lerp(b1, b2, localT));
   // 80% Contrast
   const a = Math.round(0.9 * 255);
   // Fully opaque
   // const a = 255;

   return [r, g, b, a];
}

/**
 * Main function: convert a numeric value to an RGBA color array.
 * @param {number} value - The data value (un-normalized)
 * @param {number} min - Minimum of data range
 * @param {number} max - Maximum of data range
 */

/**
 * Convert a numeric value to RGBA color for Deck.gl
 */
export function getColor(value, min = 0, max = 500) {
   if (value == null || isNaN(value)) return [200, 200, 200, 100];

   if (max === min) {
      // All values identical → use last gradient color
      return interpolateColor(1);
   }

   const ratio = (value - min) / (max - min);
   return interpolateColor(clamp(ratio));
}

/**
 * Helper for generating legend stops for UI components.
 * @param {number} min
 * @param {number} max
 * @param {number} steps
 * @returns {Array<{ value: number, color: string }>}
 */
export function generateLegendStops(minVal = 0, maxVal = 1, steps = 5) {
   if (maxVal === minVal) {
      return [
         { value: minVal, color: "rgb(180,255,180)" } // final color
      ];
   }
   const stops = [];

   for (let i = 0; i <= steps; i++) {
      const value = lerp(minVal, maxVal, i / steps);
      const t = (value - minVal) / (maxVal - minVal);
      const [r, g, b] = interpolateColor(t);
      stops.push({ value, color: `rgb(${r}, ${g}, ${b})` });
   }
   return stops;
}
