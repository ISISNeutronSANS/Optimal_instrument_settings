/** 
 * @module optics
 * Core calculations for umbra and penumbra based on geometric principles.
 * Contains: calculateUmbra(), calculatePenumbra(), 
 *          calculateBeamWidth(), calculateAngularSourceWidth(), calculateIdealSlitSize()
 */

import { safeDivide, almostEqual, mmToM } from './geometry.js';

/**
 * Calculates the radius of the umbra at the detector plane.
 * Umbra is defined by the converging cone from the source through the most
 * restrictive constraining slit (including sample aperture as the last "slit").
 * Formula: R_umbra(zD) = |SO/2 - θ_min * zD| where zD = dOs + LSD.
 * If properly focused, umbra = 0 at detector.
 *
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample distance in meters
 * @param {number} params.detectorDistance - LSD in meters (sample→detector)
 * @param {Array} params.slits - Array of slit objects {size:mm, position:m from source, enabled:boolean}
 * @returns {{umbra: number}} Umbra radius in mm
 */
export function calculateUmbra({ slits = [], sourceSize, sampleSize, dOs, detectorDistance }) {
    if (typeof sourceSize !== 'number' || typeof sampleSize !== 'number' ||
        typeof dOs !== 'number' || typeof detectorDistance !== 'number') {
        throw new Error('Invalid input parameters');
    }
    if (sourceSize <= 0 || sampleSize <= 0 || dOs <= 0 || detectorDistance < 0) {
        throw new RangeError('Sizes and distances must be positive');
    }

    // Build list of all apertures that constrain divergence: enabled slits + sample aperture
    // slit.position is the distance from the source in meters.
    const constraints = [];
    if (Array.isArray(slits)) {
        for (const s of slits) {
            if (s.enabled && typeof s.size === 'number' && typeof s.position === 'number' &&
                s.size > 0 && s.position > 0) {
                constraints.push({ id: s.id, size: s.size, position: s.position });
            }
        }
    }
    // Sample aperture is always the last constraint, at distance dOs from source
    constraints.push({ id: 'sample', size: sampleSize, position: dOs });

    // Calculate divergence for each constraint: θ_i = (SO/2 - S_i/2) / position_i
    // where position_i is the distance from source to the aperture.
    // Per docs: θ_i = (SO - S_i) / (2 * position_i)  [mm/m]
    const divergences = constraints.map(c => {
        if (almostEqual(c.position, 0)) { return { theta: 0, id: c.id, size: c.size, pos: c.position }; }
        const theta = (sourceSize - c.size) / (2 * c.position); // Half-angle mm/m
        const acceptanceAngle = c.size / c.position; // Aperture Acceptance angle [mm/m]

        return {
        sourceSize,
        theta,
        thetaDeg: 2* theta * 180 / Math.PI/1000,
        id: c.id, size: c.size,
        pos: c.position,
        acceptanceAngle,
        acceptanceAngleDeg:  acceptanceAngle * 180 / Math.PI / 1000
};
    });

    // Find the max divergence and its corresponding aperture ID
    let maxDiv = { theta: 0, id: null };
    for (const d of divergences) {
        if (d.theta >= maxDiv.theta) {
            maxDiv = d;
        }
    }

    const θ_max = maxDiv.theta;
    const isSampleConstraining = maxDiv.id === 'sample';

    const zD = dOs + detectorDistance;
    const umbraRadius = Math.abs(sourceSize / 2 - θ_max * zD);

    return { umbra: umbraRadius, isSampleConstraining, allDivergences: divergences };
}

/**
 * Calculates the penumbra radius at the detector plane.
 * Formula from docs: R_pen = LSD × (RO / dOs)
 * where RO = SO/2 (mm), LSD and dOs in meters.
 * Result in mm.
 *
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @param {number} params.detectorDistance - LSD in meters
 * @returns {{penumbra: number}} Penumbra radius in mm
 */
export function calculatePenumbra({ sourceSize, sampleSize, dOs, detectorDistance }) {
    if ([sourceSize, sampleSize, dOs, detectorDistance].some(v => typeof v !== 'number' || Number.isNaN(v))) {
        throw new Error('All input parameters must be provided and valid numbers');
    }
    if (sourceSize <= 0 || sampleSize <= 0 || dOs <= 0 || detectorDistance <= 0) {
        throw new RangeError('All size and distance parameters must be positive');
    }

    // RO = SO/2 in mm. LSD and dOs in meters. Result: mm * (mm/m) / m -> wait, units don't work.
    // Actually in the documentation R_pen is a radius. The formula is dimensionally:
    // R_pen [mm] = LSD [m] * (RO [mm] / dOs [m]). This gives mm * (mm/m) / m which is mm^2/m^2 - wrong.
    // But in practice the formula is used as-is in the spreadsheet. Let me check docs again.
    // "R_pen = LSD × (RO / dOs)"
    // The standard SANS formula for penumbra radius (shadow) is:
    // R_pen = LSD * (SO/2) / dOs  where all units are consistent.
    // If we treat LSD and dOs as dimensionless ratios (both in meters), and RO in mm:
    // R_pen [mm] = (LSD/dOs) * RO [mm]
    // So the ratio LSD/dOs is unitless, and result stays in mm. That makes sense.

    const RO = sourceSize / 2;
    const RS = sampleSize / 2;
    const d_convergence = RO * dOs / (RS + RO);
    const penumbraRadius = RO / d_convergence * (detectorDistance + dOs - d_convergence);
    return { penumbra: penumbraRadius };
}



/**
 * Calculates the source view angle (full angle) from the sample position.
 * For small angles: view angle ≈ 2 * atan(RO / dOs)
 * Result in radians.
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @returns {{viewAngleRad: number, viewAngleDeg: number, viewAngleMrad: number}}
 */
export function calculateBeamWidth({ sourceSize, sampleSize, dOs }) {
    if (typeof sourceSize !== 'number' || typeof sampleSize !== 'number' || typeof dOs !== 'number') {
        throw new Error('Invalid input parameters');
    }
    if (sourceSize <= 0 || sampleSize <= 0 || dOs <= 0) {
        throw new RangeError('Source size, sample size, and distance must be positive');
    }
    // Convert RO to meters for consistent angle calculation
    const RO_m = mmToM(sourceSize / 2);
    const RS_m = mmToM(sampleSize / 2);
    const viewAngleRad = 2* Math.atan((RO_m + RS_m) / dOs);
    return {
        viewAngleRad,
        viewAngleDeg: viewAngleRad * 180 / Math.PI,
        viewAngleMrad: viewAngleRad * 1000
    };
}

/**
 * Calculates the angular beam width (full angle) at the detector.
 * Based on θ_max divergence.
 * Result in radians.
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @param {Array} params.slits - enabled slits {size:mm, position:m from source}
 * @returns {{angularSourceRad: number, angularSourceDeg: number, angularSourceMrad: number}}
 */
export function calculateAngularSourceWidth({ sourceSize, sampleSize, dOs, slits = [] }) {
    if (typeof sourceSize !== 'number' || typeof sampleSize !== 'number' || typeof dOs !== 'number') {
        throw new Error('Invalid input parameters');
    }
    if (sourceSize <= 0 || sampleSize <= 0 || dOs <= 0) {
        throw new RangeError('Source size and distance must be positive');
    }

    const constraints = [];
    if (Array.isArray(slits)) {
        for (const s of slits) {
            if (s.enabled && typeof s.size === 'number' && typeof s.position === 'number' &&
                s.size > 0 && s.position > 0) {
                constraints.push({ size: s.size, position: s.position });
            }
        }
    }
    constraints.push({ size: sampleSize, position: dOs });

    const divergences = constraints.map(c => {
        if (almostEqual(c.position, 0)) return Infinity;
        return (sourceSize - c.size) / (2 * c.position); // mm/m
    });

    const θ_max = Math.max(...divergences);
    // Convert θ_max from mm/m to radian: 1 mm/m = 0.001 rad
    const θ_rad = θ_max / 1000;
    const angularSourceRad = 2 * θ_rad;
    return {
        angularSourceRad,
        angularSourceDeg: angularSourceRad * 180 / Math.PI,
        angularSourceMrad: angularSourceRad * 1000
    };
}

/**
 * Determines the ideal slit size required to achieve a focused umbra at the detector plane.
 * Focus condition: x(zD) = 0, i.e. SO/2 - θ * zD = 0, so θ = SO/(2*zD).
 * For a slit at position_i from source: S_i/2 = SO/2 - θ * position_i
 * Solving for S_i: S_i = SO * (1 - position_i / zD)
 * @param {number} sourceSize - SO in mm
 * @param {number} zD - total source-to-detector distance in meters (dOs + LSD)
 * @param {number} slitPosition - slit distance from source in meters
 * @returns {number} Required slit size S_i in mm.
 */
export function calculateIdealSlitSize(sourceSize, zD, slitPosition) {
    if (zD <= 0 || slitPosition < 0 || slitPosition > zD) {
        return 0;
    }
    return sourceSize * (1 - slitPosition / zD);
}

/**
* Calculates the Root Mean Square (RMS) beam size based on umbra and penumbra.
* Formula: RMS = a^2/12 + |4/96 * (a - b) * (3a^2 + 2ab + b^2) / (b - a)|
* where a is umbra size and b is penumbra size.
* 
* @param {number} umbra - Umbra size (a) in mm
* @param {number} penumbra - Penumbra size (b) in mm
* @returns {number} RMS beam size
*/
export function calculateRMSBeamSize(umbra, penumbra) {
    const a = umbra;
    const b = penumbra;

    if (a === b) {
        // Avoid division by zero. If a == b, the term (a-b)/(b-a) is -1.
        return (a * a) / 12 + Math.abs((-4 / 96) * (3 * a * a + 2 * a * b + b * b));
    }

    const term1 = (a * a) / 12;
    const term2 = Math.abs((4 / 96) * (a - b) * (3 * a * a + 2 * a * b + b * b) / (b - a));

    return term1 + term2;
}