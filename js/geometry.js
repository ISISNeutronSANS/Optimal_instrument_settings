/** 
 * @module geometry
 * Pure mathematical functions for ray tracing and aperture projection.
 * Contains: lineThroughPoints(), projectAperture(), beamEnvelope(), intersectionAtDistance(), heightAtDistance()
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

// --- Utility Functions Start ---

/**
 * Calculates the slope between two points/measurements.
 * Formula: slope = (size1 - size2) / (distance1 - distance2)
 * 
 * @param {number} sizeA - Size measurement at point A.
 * @param {number} sizeB - Size measurement at point B.
 * @param {number} distanceA - Distance associated with size A.
 * @param {number} distanceB - Distance associated with size B.
 * @returns {number} The calculated slope of the ray.
 * @throws {Error} If the distances are equal, preventing division by zero.
 */
export function calculateSlope(sizeA, sizeB, distanceA, distanceB) {
    if (Math.abs(distanceA - distanceB) < Number.EPSILON) {
        throw new Error("Cannot calculate slope: The distance difference between the two points is zero.");
    }
    return (sizeA - sizeB) / (distanceA - distanceB);
}

/**
 * Calculates the divergence angle in radians given a calculated slope.
 * Formula: divergenceAngle = Math.atan(slope)
 * 
 * @param {number} slope - The calculated slope of the ray (dy/dx).
 * @returns {number} The divergence angle in radians.
 */
export function calculateDivergenceAngle(slope) {
    return Math.atan(slope);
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
    if (!Number.isFinite(endZ)) throw new Error('Invalid end position provided');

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
 * Calculates the intersection point or position at a given distance 'z', where x(z) =0.
 * @param {Object} startPoint - Initial point {x: number, z: number}.
 * @param {number} slope - Target slope.
 * @returns {number} The projected x/r coordinate at targetZ.
 */
export function intersectionAtDistance(startPoint = { x: 0, z: 0 },slope) {
    if (typeof startPoint !== 'object' || typeof startPoint.x !== 'number' || typeof startPoint.z !== 'number') {
        throw new TypeError("startPoint must be an object with numeric x and z properties.");
    }

    // Handle case where no converging slope
    if ( slope >= 1) {
        return Infinity; // No change along path, so x remains as start point's projection.
    }

    // Linear interpolation between start X and returns z value for which x!=0 
    const intersection_Z = - startPoint.x / slope + startPoint.z;
    return intersection_Z;
}

/**
 * Calculates the extrapolated height at a given distance 'z'.
 * @param {Object} startPoint - Initial point {x: number, z: number}.
 * @param {number} slope - Target slope.
 * @param {number} targetZ - Target z-coordinate.
 * @returns {number} The projected x/r coordinate at targetZ.
 */
export function heightAtDistance(startPoint = { x: 0, z: 0 }, slope, targetZ) {
    if (typeof startPoint !== 'object' || typeof startPoint.x !== 'number' || typeof startPoint.z !== 'number') {
        throw new TypeError("startPoint must be an object with numeric x and z properties.");
    }

    const deltaZ = targetZ - startPoint.z;


    // Handle case where no travel in Z or no converging slope (slope >= 1)
    if (Math.abs(deltaZ) < Number.EPSILON || slope >= 1) {
        return startPoint.x; // No change along path, so x remains as start point's projection.
    }

    // Linear interpolation between start X and its scaled distance to targetZ
    
    return startPoint.x + slope * deltaZ;
}