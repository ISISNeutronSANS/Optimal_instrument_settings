/** 
 * @module optimizer
 * Implements the optimization logic to find slit settings that maximize flux while preserving beam quality.
 * Contains: findOptimalSlits(), evaluateConfiguration()
 */

import { calculateFluxProxy } from './flux.js';
import { calculateUmbra, calculatePenumbra,  calculateIdealSlitSize } from './optics.js';

// Threshold for umbra being considered "near zero" (in mm)
const OPTIMAL_UMBRA_THRESHOLD = 0.5;

/**
 * Rounds a value up to the nearest 0.5 increment.
 * @param {number} value - The value to round.
 * @returns {number} The rounded value.
 */
function roundUpToHalf(value) {
    return Math.ceil(value * 2) / 2;
}

/** 
 * Evaluates a given configuration against the optimization criteria (flux maximization, beam quality).
 * @param {object} config - The full instrument configuration (sourceSize, sampleSize, dOs, detectorDistance, slits).
 * @returns {{flux: number, umbra: number, penumbra: number, optimalStatus: string}} A score object.
 */
export function evaluateConfiguration(config) {
    // 1. Calculate core optical parameters
    const umbraRes = calculateUmbra(config);
    const { umbra, isSampleConstraining } = umbraRes;
    const { penumbra } = calculatePenumbra(config);

    // 2. Evaluate flux (Optimization Target 1)
    const fluxProxy = calculateFluxProxy(umbraRes.allDivergences);

    // 3. Score: flux penalized by umbra deviation from zero.
    // When umbra is near zero, score ≈ fluxProxy. When umbra is large, score is reduced.
    const umbraAbs = Math.abs(umbra || 0);
    let optimalStatus;
    if (umbraAbs <= OPTIMAL_UMBRA_THRESHOLD) {
        optimalStatus = `PASS: Optimal condition met, umbra is near zero (${umbraAbs.toFixed(4)} mm).`;
    } else {
        optimalStatus = `Warning: Optimal condition not met. Umbra detected: ${umbraAbs.toFixed(4)} mm. Optimization recommended.`;
    }

    // If a slit (not the sample) is the most restrictive, warn the user.
    if (!isSampleConstraining) {
        optimalStatus = `Warning: Please increase source size or tighten sample aperture. The beam is currently restricted by the scraper apertures.`;

    }

    return {
        flux: fluxProxy,
        umbra: umbraAbs,
        penumbra: penumbra || NaN,
        optimalStatus
    };
}

/**
 * If not already optimal (umbra > threshold), calculates slit settings that enforce umbra ≈ 0.
 * Uses focus condition: all upstream slits should follow a converging cone to detector.
 * @param {object} initialConfig - The starting configuration.
 * @returns {{slitSettings: Array<{size: number, position: number}>, statusFeedback: string}} Optimal results object.
 */
export function findOptimalSlits(initialConfig) {
    const initialEvaluation = evaluateConfiguration(initialConfig);

    // We also need to check if the sample is the constraining aperture.
    // We can get this by calling calculateUmbra directly or adding it to evaluateConfiguration's return.
    const { isSampleConstraining } = calculateUmbra(initialConfig);

    // The configuration is "Already Optimal" ONLY IF:
    // 1. Umbra is near zero AND 2. The sample is the most restrictive aperture.

    if (initialEvaluation.umbra <= OPTIMAL_UMBRA_THRESHOLD && isSampleConstraining) {
        return {
            slitSettings: initialConfig.slits?.filter(s => s.enabled).map(s => ({ id: s.id, size: s.size, position: s.position })) || [],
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
                const idealSize = roundUpToHalf(calculateIdealSlitSize(sourceSize, zD, slit.position));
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
            const idealSize = roundUpToHalf(calculateIdealSlitSize(sourceSize, zD, s.position));
            return { ...s, size: idealSize };
        }) || []
    };
    const idealEvaluation = evaluateConfiguration(hypotheticalConfig);

    const firstSetting = hypotheticalOptimalSlitSettings[0];
    const sizeStr = firstSetting ? `${firstSetting.size.toFixed(4)} mm` : 'N/A';
    const posStr = firstSetting ? `${firstSetting.position.toFixed(2)} m` : 'N/A';

    // Update the feedback message to be more descriptive if the issue is the constraining aperture
    let feedback = `ACTION REQUIRED: Umbra (${initialEvaluation.umbra.toFixed(4)} mm) is too large.`;
    if (!isSampleConstraining) {
        feedback = `ACTION REQUIRED: Beam is restricted by scraper slits.`;
    }
    feedback += ` Recommend updating slit parameters to achieve umbra ≈ 0.`;

    return {
        slitSettings: hypotheticalOptimalSlitSettings,
        statusFeedback: feedback
    };
}



