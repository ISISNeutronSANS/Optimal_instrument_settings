/** 
 * @module optics
 * Core calculations for umbra and penumbra based on geometric principles.
 * Contains: calculateUmbra(), calculatePenumbra(), calculateDetectorBeamWidth(),
 *          calculateSourceView(), calculateAngularBeamWidth(), calculateIdealSlitSize()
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
                constraints.push({ size: s.size, position: s.position });
            }
        }
    }
    // Sample aperture is always the last constraint, at distance dOs from source
    constraints.push({ size: sampleSize, position: dOs });

    // Calculate divergence for each constraint: θ_i = (SO/2 - S_i/2) / position_i
    // where position_i is the distance from source to the aperture.
    // Per docs: θ_i = (SO - S_i) / (2 * position_i)  [mm/m]
    const divergences = constraints.map(c => {
        if (almostEqual(c.position, 0)) return Infinity;
        return (sourceSize - c.size) / (2 * c.position); // mm/m
    });

    const θ_min = Math.min(...divergences);

    // Umbra at detector (zD = dOs + LSD)
    // x(z) = SO/2 - θ*z. At z = dOs + LSD:
    // R_umbra = |SO/2 - θ_min * (dOs + detectorDistance)|
    // θ_min in mm/m, zD in m, result in mm.
    const zD = dOs + detectorDistance;
    const umbraRadius = Math.abs(sourceSize / 2 - θ_min * zD);

    return { umbra: umbraRadius };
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
    const penumbraRadius = detectorDistance * (RO / dOs);
    return { penumbra: penumbraRadius };
}

/**
 * Calculates the total beam width at the detector.
 * Formula from docs: R_total = abs(RS - LSD * ((RO + RS) / dOs))
 * where RO = SO/2, RS = SS/2 in mm. LSD and dOs in meters.
 * Result in mm.
 *
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @param {number} params.detectorDistance - LSD in meters
 * @returns {{totalWidth: number}} Total beam radius in mm
 */
export function calculateDetectorBeamWidth({ sourceSize, sampleSize, dOs, detectorDistance }) {
    if ([sourceSize, sampleSize, dOs, detectorDistance].some(v => typeof v !== 'number' || Number.isNaN(v))) {
        throw new Error('Invalid aperture parameters');
    }
    if (sourceSize <= 0 || sampleSize <= 0 || dOs <= 0 || detectorDistance <= 0) {
        throw new RangeError('Sizes and distances must be positive');
    }

    const RO = sourceSize / 2;
    const RS = sampleSize / 2;
    // Again, treat LSD/dOs as dimensionless ratio. Result in mm.
    const totalRadius = Math.abs(RS - detectorDistance * ((RO + RS) / dOs));
    return { totalWidth: totalRadius };
}

/**
 * Calculates the source view angle (full angle) from the sample position.
 * For small angles: view angle ≈ 2 * atan(RO / dOs)
 * Result in radians.
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.dOs - source→sample in meters
 * @returns {{viewAngleRad: number, viewAngleDeg: number, viewAngleMrad: number}}
 */
export function calculateSourceView({ sourceSize, dOs }) {
    if (typeof sourceSize !== 'number' || typeof dOs !== 'number') {
        throw new Error('Invalid input parameters');
    }
    if (sourceSize <= 0 || dOs <= 0) {
        throw new RangeError('Source size and distance must be positive');
    }
    // Convert RO to meters for consistent angle calculation
    const RO_m = mmToM(sourceSize / 2);
    const viewAngleRad = 2 * Math.atan(RO_m / dOs);
    return {
        viewAngleRad,
        viewAngleDeg: viewAngleRad * 180 / Math.PI,
        viewAngleMrad: viewAngleRad * 1000
    };
}

/**
 * Calculates the angular beam width (full angle) at the detector.
 * Based on θ_min divergence.
 * Result in radians.
 * @param {Object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @param {Array} params.slits - enabled slits {size:mm, position:m from source}
 * @returns {{angularWidthRad: number, angularWidthDeg: number, angularWidthMrad: number}}
 */
export function calculateAngularBeamWidth({ sourceSize, sampleSize, dOs, slits = [] }) {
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

    const θ_min = Math.min(...divergences);
    // Convert θ_min from mm/m to radian: 1 mm/m = 0.001 rad
    const θ_rad = θ_min / 1000;
    const angularWidthRad = 2 * θ_rad;
    return {
        angularWidthRad,
        angularWidthDeg: angularWidthRad * 180 / Math.PI,
        angularWidthMrad: angularWidthRad * 1000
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