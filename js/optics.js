/** 
 * @module optics
 * Core calculations for umbra and penumbra based on geometric principles.
 * Contains: calculateUmbra(), calculatePenumbra(), calculateDetectorBeamWidth()
 */

import { safeDivide, almostEqual } from './geometry.js';

/**
 * Calculates the radius of the umbra at a given detector plane distance.
 * Supports arbitrary number of slits and source/sample apertures.
 * 
 * @param {Object} params - Object containing geometric parameters:
 * - slits: Array of enabled slit objects with size and distance properties
 * - dOsCentimeter: Source-to-object distance in cm
 * - detectorDistanceMeter: Distance from LSD to detector in meters
 *
 * @returns {{umbra: number}} Predicted umbra radius in meters
 */
export function calculateUmbra({ slits = [], dOsCentimeter, detectorDistanceMeter }) {
    // Input validation
    if (!Array.isArray(slits) || !slits.length ||
        typeof dOsCentimeter !== 'number' ||
        typeof detectorDistanceMeter !== 'number') {
        throw new Error('Invalid input parameters');
    }

    // Filter only enabled slits with valid geometry
    const validSlits = slits.filter(slit =>
        slit.enabled &&
        typeof slit.size === 'number' && typeof slit.distance === 'number' &&
        slit.size > 0 && slit.distance > 0
    );

    if (!validSlits.length) return { umbra: 0 };

    // Find the most restrictive (tightest) constraining slit
    const minSlit = validSlits.reduce((a, b) =>
        a.size / a.distance < b.size / b.distance ? a : b
    );

    // Calculate divergence angle in radians
    const divergenceAngle = Math.atan(minSlit.size / minSlit.distance);

    // Convert detector distance to meters
    const lsdMeters = (dOsCentimeter / 100) + detectorDistanceMeter;

    // Calculate and return umbra radius
    const umbraRadius = Math.tan(divergenceAngle * lsdMeters);

    return { umbra: umbrellaRadius };
}



/**
 * Calculates the penumbra radius at the detector plane.
 *
 * @param {Object} params - Geometric input parameters including:
 *   - sourceSize (SO): Source size in meters
 *   - sampleSize (SS): Sample size in meters
 *   - dOs: Distance between source and object in centimeters
 *   - detectorDistance: Detector-source distance in meters (converted to cm internally)
 * @returns {number} Penumbra radius at the detector plane in centimeters
 */
export function calculatePenumbra({
    sourceSize, // RO [m]
    sampleSize, // SS [m]
    dOsCentimeter, // [cm]
    detectorDistanceMeter // LSD [m]
}) {
    if (
        ![
            sourceSize,
            sampleSize,
            dOsCentimeter,
            detectorDistanceMeter
        ].every(val => val !== undefined && !Number.isNaN(val))
    ) {
        throw new Error('All input parameters must be provided and valid numbers');
    }

    // Validate positive inputs
    const validator = (key, value) => {
        if (value <= 0) {
            throw new RangeError(`${key} must be positive`);
        }
        return true;
    };

    [
        ['sourceSize', sourceSize],
        ['sampleSize', sampleSize],
        ['dOsCentimeter', dOsCentimeter],
        ['detectorDistanceMeter', detectorDistanceMeter]
    ].forEach(([label, value]) => validator(label, value));

    // Convert all distances to centimeters for unit consistency
    const LSD_cm = detectorDistanceMeter * 100; // convert [m] to [cm]

    // Calculate penumbra using the formula: 
    // R_pen = (LSD in cm) × (RO / d_Os)
    const RO_dOs_ratio = sourceSize / (dOsCentimeter);
    return LSD_cm * RO_dOs_ratio;
}
export function calculateDetectorBeamWidth(params) {
    // Validate required inputs exist and are positive numbers (> 0)
    if (!params.slits?.length || !params.dOsCentimeter ||
        params.slits.some(s => s.size <= 0 || s.distance <= 0)) {
        throw new Error('Invalid aperture parameters');
    }

    const { slits, dOsCentimeter, detectorDistanceMeters } = params;

    // Filter valid apertures
    const validSlits = slits.filter(s =>
        s.size > 0 && s.distance > 0 && !isNaN(s.size) && !isNaN(s.distance)
    );

    if (validSlits.length < 1) {
        return { totalWidth: 0 };
    }

    // Calculate divergence angle: min slit configuration
    const θ_min = Math.min(...validSlits.map(s =>
        s.size / (s.distance / 2)  // half-divergence angle from this slit
    ));

    // Convert LSD to meters for calculation consistency
    const umbraRadius = Math.tan(θ_min * detectorDistanceMeters);

    // Find most constraining source/slit size
    const maxSourceSize = Math.max(...validSlits.map(s => s.size));
    const minDist = Math.min(...validSlits.map(s => s.distance));

    // Penumbra formula: normalized by minimum distance
    const penumbraRadius = (detectorDistanceMeters / 100) *
        (maxSourceSize / minDist);

    // Return conservative total beam width (most critical shadow)
    return { totalWidth: Math.max(umbraRadius, penumbraRadius) };
}