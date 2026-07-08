/** 
 * @module flux
 * Implements phase-space scaling and count rate calculations for SANS.
 * Contains: calculateFluxProxy()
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

