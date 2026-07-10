/** 
 * @module flux
 * Implements phase-space scaling and count rate calculations for SANS.
 * Contains: calculateFluxProxy()
 */

import { almostEqual } from './geometry.js';

/**
 * Calculates the Flux Proxy.
 * Flux Proxy = min(thetaDeg) * min(acceptanceAngleDeg)
 * 
 * @param {Array} divergences - List of aperture divergence objects containing thetaDeg and acceptanceAngle
 * @returns {number} The calculated flux proxy value
 */
export function calculateFluxProxy(divergences) {
    if (!divergences || divergences.length === 0) return 0;

    // Filter out non-finite values to ensure correct Math.min calculation
    const validThetas = divergences
        .map(d => d.thetaDeg)
        .filter(v => isFinite(v));

    const validAcceptances = divergences
        .map(d => {
            // Convert acceptanceAngle (mm/m) to degrees for the proxy
            // 1 mm/m = 0.001 rad. Angle = atan(size/pos) approx size/pos
            // acceptanceAngleDeg = (acceptanceAngle / 1000) * (180 / Math.PI)
            return (d.acceptanceAngle / 1000) * (180 / Math.PI);
        })
        .filter(v => isFinite(v));

    if (validThetas.length === 0 || validAcceptances.length === 0) return 0;

    const minTheta = Math.min(...validThetas);
    const minAcceptance = Math.min(...validAcceptances);

    return minTheta * minAcceptance;
}
