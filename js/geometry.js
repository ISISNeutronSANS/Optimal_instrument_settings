/** 
 * @module geometry
 * Pure mathematical functions for ray tracing and aperture projection.
 * Contains: lineThroughPoints(), projectAperture(), beamEnvelope(), intersectionAtDistance()
 */

// Constants
export const EPS = 1e-12;
export const EPS = 1e-12;

/** Checks if two numbers are almost equal within the defined tolerance. */
export function almostEqual(a, b) {
    return Math.abs(a - b) <= EPS;
}

/** Clamps a value between a min and max range. */
export function clamp(value, min = -Infinity, max = Infinity) {
    return Math.max(min, Math.min(max, value));
}

/** Performs safe division to prevent NaN/Infinity propagation. */
export function safeDivide(numerator, denominator) {
    if (almostEqual(denominator, 0)) {
        console.warn("Division by zero detected.");
        return NaN; // Or a defined large sentinel value depending on physics context
    }
    return numerator / denominator;
}

/**
 * Calculates the line passing through two points in 2D/3D space (simplified for 1D transverse plane analysis).
 * @param {Object} p1 - {x: number, z: number}
 * @param {Object} p2 - {x: number, z: number}
 * @returns {object} Object describing the line parameters.
 */
export function lineThroughPoints(p1, p2) {
    // Placeholder implementation for ray propagation or geometric calculation.
    // Logic must be refined based on 01_geometry.md theory.
    return null;
}

/**
 * Projects an aperture (e.g., source or slit) onto a given distance plane.
 * @param {number} size - The physical size of the aperture/slit.
 * @param {number} startZ - Starting z-coordinate.
 * @param {number} endZ - Ending z-coordinate.
 * @returns {number} Projected size at the endpoint (simplified).
 */
export function projectAperture(size, startZ, endZ) {
    // Placeholder implementation for aperture projection.
    return size; 
}

/**
 * Calculates the beam envelope or maximum radial extent along a path.
 * @param {Array<{z: number, r: number}>} points - Array of (z, r) data points defining the beam edges.
 * @returns {number} The calculated envelope width.
 */
export function beamEnvelope(points) {
    // Placeholder implementation for trajectory analysis.
    return 0;
}

/**
 * Calculates the intersection point or position at a given distance 'z'.
 * @param {Object} startPoint - Initial point {x: number, z: number}.
 * @param {number} targetZ - Target z-coordinate.
 * @returns {number} The projected x/r coordinate at targetZ.
 */
export function intersectionAtDistance(startPoint, targetZ) {
    // Placeholder implementation for detector projection or intersection calculation.
    return 0;
}