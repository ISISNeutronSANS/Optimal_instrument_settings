/** 
 * @module optics
 * Core calculations for umbra and penumbra based on geometric principles.
 * Contains: calculateUmbra(), calculatePenumbra(), calculateDetectorBeamWidth(), calculateIdealSlitSize()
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
export function calculateUmbra({ slits = [], dOs, detectorDistance }) {
    // Input validation
    if (!Array.isArray(slits) || !slits.length ||
        typeof dOs !== 'number' ||
        typeof detectorDistance !== 'number') {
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
    const lsdMeters = (dOs / 100) + detectorDistance;

    // Calculate and return umbra radius
    const umbraRadius = Math.tan(divergenceAngle * lsdMeters);

    return { umbra: umbraRadius };
}



/**
 * Calculates the penumbra radius at the detector plane.
 *
 * @param {Object} params - Geometric input parameters including:
 *   - sourceSize (SO): Source size in meters
 *   - sampleSize (SS): Sample size in meters
 *   - dOs: Distance between source and sample in meters
 *   - detectorDistance: Detector-source distance in meters (converted to cm internally)
 * @returns {number} Penumbra radius at the detector plane in centimeters
 */
export function calculatePenumbra({
    sourceSize, // SO [mm]
    sampleSize, // SS [mm]
    dOs, // [m]
    detectorDistance // LSD [m]
}) {
    if (
        ![
            sourceSize,
            sampleSize,
            dOs,
            detectorDistance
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
        ['dOsMeter', dOs],
        ['detectorDistanceMeter', detectorDistance]
    ].forEach(([label, value]) => validator(label, value));

    // Convert all distances to millimeters for unit consistency
    const LSD_mm = detectorDistance * 1000; // convert [m] to [mm]
    const dOs_mm = dOs * 1000; // convert [m] to [mm]

    // Calculate penumbra using the formula: 
    // R_pen = (LSD in mm) × (RO / d_Os)
    const RO_dOs_ratio = sourceSize / 2 / (dOs_mm);
    return { penumbra: LSD_mm * RO_dOs_ratio };
}
export function calculateDetectorBeamWidth(params) {
    // Validate required inputs exist and are positive numbers (> 0)
    if (!params.slits?.length || !params.dOs||
        params.slits.some(s => s.size <= 0 || s.distance <= 0)) {
        throw new Error('Invalid aperture parameters');
    }

    const { slits, dOs, detectorDistance } = params;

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
    const umbraRadius = Math.tan(θ_min * detectorDistance);

    // Find most constraining source/slit size
    const maxSourceSize = Math.max(...validSlits.map(s => s.size));
    const minDist = Math.min(...validSlits.map(s => s.distance));

    // Penumbra formula: normalized by minimum distance
    const penumbraRadius = (detectorDistance / 100) *
        (maxSourceSize / minDist);

    // Return conservative total beam width (most critical shadow)
    return { totalWidth: Math.max(umbraRadius, penumbraRadius) };
}

/**
* Determines the ideal slit size required to achieve a focussed umbra at the detector plane.
* 
* @param {number} theta_min - The desired requested divergence angle in radians.
* @param {number} slitPositionDistance - Distance of the current slit from the detector [m].
* @returns {number} The expected aperture size (S_req) in meters.
*/
export function calculateIdealSlitSize(theta_min, slitPositionDistance) {
    // We know slit_size = tan(theta_min * slitPositionDistance)

    // Now find S_req based on this required angle (S/D) = tan(requiredAngle). 
    return Math.tan(requiredAngle) * slitPositionDistance;
}