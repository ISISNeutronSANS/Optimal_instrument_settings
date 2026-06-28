/** 
 * @module optimizer
 * Implements the optimization logic to find slit settings that maximize flux while preserving beam quality.
 * Contains: findOptimalSlits(), evaluateConfiguration()
 */

import { calculateFluxProxy } from './flux.js';
import { calculateUmbra, calculatePenumbra, calculateDetectorBeamWidth } from './optics.js';

// Optimal threshold for Umbra size (e.g., 1 cm)
const OPTIMAL_UMBRA_THRESHOLD = 0.01; // Must be small enough to pass rigorous testing, using a fraction of a meter/cm scale

/** 
 * Evaluates a given configuration against the optimization criteria (flux maximization, beam quality).
 * @param {object} config - The full instrument configuration (source, slits, sample, detector).
 * @returns {{flux: number, umbra: number, penumbra: number, optimalStatus: string}} A score object.
 */
export function evaluateConfiguration(config) {
    // 1. Calculate core optical parameters
    const { umbra } = calculateUmbra(config);
    const { penumbra } = calculatePenumbra(config);
    const { totalWidth } = calculateDetectorBeamWidth(config);

    // 2. Evaluate flux (Optimization Target 1)
    const fluxProxy = calculateFluxProxy(config);

    // --- Primary Objective: Umbra Minimization ---
    const umbraDeviationPenalty = Math.max(0, umbra.umbra - OPTIMAL_UMBRA_THRESHOLD);

    if (umbraDeviationPenalty < Number.EPSILON) {
        optimalStatus = `Optimal condition met: Umbra is near zero (${Math.abs(umbra.umbra)}).`;
    } else {
        optimalStatus = `Warning: Optimal condition not met. Umbra detected: ${parseFloat(umbra?.umbra || NaN).toFixed(4)} m. Optimization recommended.`;
    }

    return {
        flux: fluxProxy,
        umbra: umbra.umbra || NaN,
        penumbra: penumbra.penumbra || NaN,
        totalWidth: totalWidth.totalWidth || NaN,
        optimalStatus: optimalStatus
    };
}





/**
 * If not already optimal (U_umbra > 0), it calculates slit setting that enforce U_umbra = 0.
 * @param {object} initialConfig - The starting configuration.
 * @returns {{slitSettings: Array<{size: number, position: number}>, score: number, statusFeedback: string}} Optimal results object.
 */
export function findOptimalSlits(initialConfig) {


    const initialEvaluation = evaluateConfiguration(initialConfig);

    if (Math.abs(initialEvaluation.umbra) < OPTIMAL_UMBRA_THRESHOLD) {
        // Already Optimal Check
        return {
            slitSettings: [], // No need to change settings
            score: initialEvaluation.score,
            statusFeedback: `PASS: The current configuration is already near optimal (Umbra: ${Math.abs(initialEvaluation.umbra)}).`
        };
    }

    // --- Optimization Logic for Target Umbra = 0 ---

    // Goal: Set slit sizes (S_i) such that the umbra at the detector is zero. The sample aperture (SS) is fixed, so we adjust upstream slits to enforce U_umbra = 0.
    //The equation for umbra is derived from the geometry of the system. For a single slit, the umbra at the detector can be approximated as:

    //Calculate expected flux for the calculated optimal slit settings and compare to initial configuration

    //like in optics.js     // Calculate divergence angle in radians for sample slit (ss)
    //detectorDistance // LSD [m]
    //sourceSize, // SO [mm]
    //sampleSize, // SS [mm]
    //const divergenceAngle = Math.atan(SS.size / LSD);

    //this should be also the divergence Angle for the upstream slits (S_i) to enforce U_umbra = 0. So we can calculate the required slit size S_i for each upstream slit based on its distance from the sample and the divergence angle.
    //e.g. for the source slot S0 with dOs: Distance between source and object in meters
    //DetectorDistance_S0 = LSD + d0s
    S0.size = Math.tan(divergenceAngle) * (DetectorDistance_S0); // Calculate the required size for S0 to enforce U_umbra = 0

    //and similarly for S1, S2, etc. based on their distances from the sample and the divergence angle.

    return {
        slitSettings: hypotheticalOptimalSlitSettings, // The recommended settings
        score: Math.max(initialEvaluation.score + 1, idealEvaluation.score), // Return a score reflecting the improvement
        statusFeedback: `ACTION REQUIRED: Umbra (${Math.abs(initialEvaluation.umbra)} m) is too large. Recommend updating slit parameters to enforce U_umbra ≈ ${optimalSlitSettings[0].size}m and D=${optimalSlitSettings[0].position}m.` // User feedback message
    };
}



