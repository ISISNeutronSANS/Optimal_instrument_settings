/** 
 * @module geometry
 * Pure mathematical functions for ray tracing and aperture projection.
 * Contains: lineThroughPoints(), projectAperture(), beamEnvelope(), intersectionAtDistance(), heightAtDistance()
 */

// Constants
export const EPS = 1e-12;

/** Checks if two numbers are almost equal within the defined tolerance.
 * Uses relative tolerance when numbers are large. */
export function almostEqual(a, b, absTol = EPS, relTol = EPS) {
    if (a === b) return true;
    const diff = Math.abs(a - b);
    const maxAbs = Math.max(Math.abs(a), Math.abs(b));
    if (maxAbs === 0) return diff <= absTol;
    return diff <= absTol + relTol * maxAbs;
}

/** Clamps a value between a min and max range. */
export function clamp(value, min = -Infinity, max = Infinity) {
    return Math.max(min, Math.min(max, value));
}

/** Performs safe division to prevent NaN/Infinity propagation.
 * Returns 0 if denominator is near zero, avoiding NaN. */
export function safeDivide(numerator, denominator, fallback = 0) {
    if (almostEqual(denominator, 0)) {
        return fallback;
    }
    return numerator / denominator;
}

/**
 * Calculates the line passing through two points in the transverse plane.
 * Returns slope (dx/dz) and intercept.
 * @param {Object} p1 - {x: number, z: number}
 * @param {Object} p2 - {x: number, z: number}
 * @returns {{slope: number, intercept: number, z1: number, z2: number}}
 */
export function lineThroughPoints(p1, p2) {
    if (typeof p1 !== 'object' || typeof p2 !== 'object' ||
        typeof p1.x !== 'number' || typeof p1.z !== 'number' ||
        typeof p2.x !== 'number' || typeof p2.z !== 'number') {
        throw new TypeError("Points must be objects with numeric x and z properties.");
    }
    if (almostEqual(p1.z, p2.z)) {
        throw new Error("Cannot define line: both points have the same z coordinate.");
    }
    const slope = (p2.x - p1.x) / (p2.z - p1.z);
    const intercept = p1.x - slope * p1.z;
    return { slope, intercept, z1: p1.z, z2: p2.z };
}

/**
 * Projects an aperture (e.g., source or slit) onto a given distance plane using similar triangles.
 * In the documentation, ray equation is x(z) = SO/2 - θ*z. This projects the half-size linearly.
 * For aperture projection, the full size scales linearly with distance from focus point.
 * Here we compute the projected half-height at endZ from a point at startZ with given half-size.
 * @param {number} halfSize - Half-size of aperture (e.g., SO/2) in meters.
 * @param {number} startZ - Starting z-coordinate of aperture.
 * @param {number} endZ - Target z-coordinate.
 * @param {number} focusZ - z-coordinate of focus point (default Infinity for parallel projection, or source for simple scaling).
 * For ray projection from a source at z=0: projectedHalfSize = halfSize * (endZ / startZ) when projecting from source plane.
 * Simpler: returns the linearly scaled size assuming source at origin.
 * @returns {number} Projected half-size at endZ.
 */
export function projectAperture(halfSize, startZ, endZ) {
    if (!Number.isFinite(startZ) || !Number.isFinite(endZ)) {
        throw new Error('Invalid position provided');
    }
    if (almostEqual(startZ, 0)) {
        return halfSize; // No projection from origin
    }
    return halfSize * (endZ / startZ);
}

/**
 * Calculates the beam envelope or maximum radial extent along a path.
 * @param {Array<{z: number, r: number}>} points - Array of (z, r) data points defining the beam edges.
 * @returns {number} The calculated envelope width (max radius).
 */
export function beamEnvelope(points = []) {
    if (!Array.isArray(points)) {
        throw new TypeError("Input must be an array of objects with 'z' and 'r'.");
    }
    if (points.length === 0) return 0;
    return Math.max(...points.map(p => p?.r ?? 0));
}

/**
 * Calculates the intersection z-coordinate where height becomes zero (x=0).
 * Given x(z) = x0 + slope*(z - z0), solve for x(z)=0.
 * @param {Object} startPoint - Initial point {x: number, z: number}.
 * @param {number} slope - dx/dz.
 * @returns {number} The z coordinate where x=0.
 */
export function intersectionAtDistance(startPoint = { x: 0, z: 0 }, slope) {
    if (typeof startPoint !== 'object' || typeof startPoint.x !== 'number' || typeof startPoint.z !== 'number') {
        throw new TypeError("startPoint must be an object with numeric x and z properties.");
    }
    if (almostEqual(slope, 0)) {
        return startPoint.x === 0 ? startPoint.z : Infinity;
    }
    return startPoint.z - startPoint.x / slope;
}

/**
 * Calculates the extrapolated height at a given distance 'z'.
 * x(z) = x0 + slope * (z - z0)
 * @param {Object} startPoint - Initial point {x: number, z: number}.
 * @param {number} slope - dx/dz.
 * @param {number} targetZ - Target z-coordinate.
 * @returns {number} The projected x/r coordinate at targetZ.
 */
export function heightAtDistance(startPoint = { x: 0, z: 0 }, slope, targetZ) {
    if (typeof startPoint !== 'object' || typeof startPoint.x !== 'number' || typeof startPoint.z !== 'number') {
        throw new TypeError("startPoint must be an object with numeric x and z properties.");
    }
    if (!Number.isFinite(targetZ)) {
        throw new TypeError("targetZ must be a finite number.");
    }
    const deltaZ = targetZ - startPoint.z;
    return startPoint.x + slope * deltaZ;
}

/** Convert size from mm to meters. */
export function mmToM(mm) {
    return mm / 1000;
}

/** Convert size from meters to mm. */
export function mToMM(m) {
    return m * 1000;
}

/** Convert angle in radians to degrees. */
export function radToDeg(rad) {
    return rad * 180 / Math.PI;
}

/** Convert angle in radians to milliradians. */
export function radToMrad(rad) {
    return rad * 1000;
}