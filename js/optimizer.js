/** 
 * @module optimizer
 * Implements the optimization logic to find slit settings that maximize flux while preserving beam quality.
 * Contains: findOptimalSlits(), evaluateConfiguration()
 */

import { calculateFluxProxy } from './flux.js';
import { calculateUmbra, calculatePenumbra, calculateDetectorBeamWidth, calculateIdealSlitSize } from './optics.js';

// Threshold for umbra being considered "near zero" (in mm)
const OPTIMAL_UMBRA_THRESHOLD = 0.01;

/** 
 * Evaluates a given configuration against the optimization criteria (flux maximization, beam quality).
 * @param {object} config - The full instrument configuration (sourceSize, sampleSize, dOs, detectorDistance, slits).
 * @returns {{flux: number, umbra: number, penumbra: number, totalWidth: number, score: number, optimalStatus: string}} A score object.
 */
export function evaluateConfiguration(config) {
    // 1. Calculate core optical parameters
    const { umbra } = calculateUmbra(config);
    const { penumbra } = calculatePenumbra(config);
    const { totalWidth } = calculateDetectorBeamWidth(config);

    // 2. Evaluate flux (Optimization Target 1)
    const fluxProxy = calculateFluxProxy(config);

    // 3. Score: flux penalized by umbra deviation from zero.
    // When umbra is near zero, score ≈ fluxProxy. When umbra is large, score is reduced.
    const umbraAbs = Math.abs(umbra || 0);
    const score = fluxProxy / (1 + umbraAbs);

    let optimalStatus;
    if (umbraAbs <= OPTIMAL_UMBRA_THRESHOLD) {
        optimalStatus = `Optimal condition met: Umbra is near zero (${umbraAbs.toFixed(4)} mm).`;
    } else {
        optimalStatus = `Warning: Optimal condition not met. Umbra detected: ${umbraAbs.toFixed(4)} mm. Optimization recommended.`;
    }

    return {
        flux: fluxProxy,
        umbra: umbraAbs,
        penumbra: penumbra || NaN,
        totalWidth: totalWidth || NaN,
        score,
        optimalStatus
    };
}

/**
 * If not already optimal (umbra > threshold), calculates slit settings that enforce umbra ≈ 0.
 * Uses focus condition: all upstream slits should follow a converging cone to detector.
 * @param {object} initialConfig - The starting configuration.
 * @returns {{slitSettings: Array<{size: number, position: number}>, score: number, statusFeedback: string}} Optimal results object.
 */
export function findOptimalSlits(initialConfig) {
    const initialEvaluation = evaluateConfiguration(initialConfig);

    if (initialEvaluation.umbra <= OPTIMAL_UMBRA_THRESHOLD) {
        // Already Optimal Check
        return {
            slitSettings: initialConfig.slits?.filter(s => s.enabled).map(s => ({ id: s.id, size: s.size, position: s.position })) || [],
            score: initialEvaluation.score,
            statusFeedback: `PASS: The current configuration is already near optimal (Umbra: ${initialEvaluation.umbra.toFixed(4)} mm).`
        };
    }

    // --- Optimization Logic for Target Umbra = 0 ---
    // For focus at detector (zD = dOs + LSD), the ideal slit size at position_i from source is:
    // S_i = SO * (1 - position_i / zD)
    const { sourceSize, dOs, detectorDistance } = initialConfig;
    const zD = dOs + detectorDistance;

    const hypotheticalOptimalSlitSettings = [];
    if (Array.isArray(initialConfig.slits)) {
        for (const slit of initialConfig.slits) {
            if (slit.enabled) {
                const idealSize = calculateIdealSlitSize(sourceSize, zD, slit.position);
                hypotheticalOptimalSlitSettings.push({
                    id: slit.id,
                    size: idealSize,
                    position: slit.position
                });
            }
        }
    }

    // Evaluate hypothetical configuration with ideal slits
    const hypotheticalConfig = {
        ...initialConfig,
        slits: initialConfig.slits?.map(s => {
            if (!s.enabled) return s;
            const idealSize = calculateIdealSlitSize(sourceSize, zD, s.position);
            return { ...s, size: idealSize };
        }) || []
    };
    const idealEvaluation = evaluateConfiguration(hypotheticalConfig);

    const firstSetting = hypotheticalOptimalSlitSettings[0];
    const sizeStr = firstSetting ? `${firstSetting.size.toFixed(4)} mm` : 'N/A';
    const posStr = firstSetting ? `${firstSetting.position.toFixed(2)} m` : 'N/A';

    return {
        slitSettings: hypotheticalOptimalSlitSettings,
        score: Math.max(initialEvaluation.score, idealEvaluation.score),
        statusFeedback: `ACTION REQUIRED: Umbra (${initialEvaluation.umbra.toFixed(4)} mm) is too large. Recommend updating slit parameters to enforce umbra ≈ 0 (e.g. size ${sizeStr} at ${posStr}).`
    };
}



