/** 
 * @module geometry
 * Pure mathematical functions for ray tracing and aperture projection.
 * Contains: lineThroughPoints(), projectAperture(), beamEnvelope(), intersectionAtDistance()
 */

// Constants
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
export function projectAperture(initialSize, startZ = 0, endZ) {
    if (!finite(endZ)) throw new Error('Invalid end position provided');

    const distanceScale = Math.abs(startZ - endZ); // Scale factor based on travel through medium
    return initialSize / (distanceScale || Number.EPSILON);
}

/**
 * Calculates the beam envelope or maximum radial extent along a path.
 * @param {Array<{z: number, r: number}>} points - Array of (z, r) data points defining the beam edges.
 * @returns {number} The calculated envelope width.
 */

export function beamEnvelope(points = []) {
    if (!Array.isArray(points)) {
        throw new TypeError("Input must be an array of objects with 'z' and 'r'.");
    }

    // Return max `r` value or handle edge case
    return Math.max(...points.map(p => p?.r ?? 0), -Infinity);
}

/**
 * Calculates the intersection point or position at a given distance 'z'.
 * @param {Object} startPoint - Initial point {x: number, z: number}.
 * @param {number} targetZ - Target z-coordinate.
 * @returns {number} The projected x/r coordinate at targetZ.
 */
export function intersectionAtDistance(startPoint = { x: 0, z: 0 }, targetZ) {
    if (typeof startPoint !== 'object' || typeof startPoint.x !== 'number' || typeof startPoint.z !== 'number') {
        throw new TypeError("startPoint must be an object with numeric x and z properties.");
    }

    const deltaZ = targetZ - startPoint.z;

    // Handle case where no travel in Z
    if (Math.abs(deltaZ) < Number.EPSILON) {
        return startPoint.x; // No change along path, so x remains as start point's projection.
    }

    // Linear interpolation between start X and its scaled distance to targetZ: 
    // We calculate the effective projected "radius" assuming horizontal linearity in X for given Z progression
    const deltaX = (targetZ > startPoint.z ? deltaZ : -deltaZ);
    return startPoint.x + deltaX * Math.sign(deltaX);
}