/** 
 * @module flux
 * Implements phase-space scaling and count rate calculations for SANS.
 * Contains: calculateFluxProxy(), calculateRelativeFlux()
 */

import { almostEqual } from './geometry.js';

/**
 * Calculates the dimensionless flux proxy proportional to phase space acceptance volume.
 * Formula from docs: count rate ∝ B * RO^2 * RS^2 / dOs^2
 * where RO = SO/2, RS = SS/2 (both in mm). B (moderator brightness) is treated as 1 here
 * for dimensionless proxy. dOs in meters.
 * @param {object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @returns {number} The calculated flux proxy (proportional to count rate).
 */
export function calculateFluxProxy(params) {
    if (!params || typeof params.sourceSize !== 'number' || typeof params.sampleSize !== 'number' || typeof params.dOs !== 'number') {
        throw new Error('Invalid input parameters: sourceSize, sampleSize, dOs required');
    }
    const { sourceSize, sampleSize, dOs } = params;
    if (sourceSize <= 0 || sampleSize <= 0 || dOs <= 0) {
        throw new RangeError('Sizes and distances must be positive');
    }
    const RO = sourceSize / 2;
    const RS = sampleSize / 2;
    return (RO * RO * RS * RS) / (dOs * dOs);
}

/**
 * Calculates the relative flux by comparing current settings to an optimal reference state.
 * The "optimal" reference is the same geometry but with sample aperture removed
 * as a constraint (i.e., using only the source and slits). In practice, we normalize
 * against a reference configuration. Here we compute ratio of current flux proxy
 * to reference flux proxy.
 * @param {object} params
 * @param {number} params.sourceSize - SO in mm
 * @param {number} params.sampleSize - SS in mm
 * @param {number} params.dOs - source→sample in meters
 * @param {object} [params.reference] - Optional reference {sourceSize, sampleSize, dOs}
 * @returns {number} A unitless ratio (0-1+) indicating relative flux.
 */
export function calculateRelativeFlux(params) {
    if (!params || typeof params.sourceSize !== 'number' || typeof params.sampleSize !== 'number' || typeof params.dOs !== 'number') {
        throw new Error('Invalid input parameters');
    }
    const currentFlux = calculateFluxProxy(params);
    // Reference: same source size and dOs, but with sampleSize = sourceSize (no additional clipping)
    // This gives the maximum possible flux for that source and collimation.
    const reference = params.reference || {
        sourceSize: params.sourceSize,
        sampleSize: params.sourceSize, // unconstrained sample
        dOs: params.dOs
    };
    const refFlux = calculateFluxProxy(reference);
    if (almostEqual(refFlux, 0)) {
        return 0;
    }
    return currentFlux / refFlux;
}