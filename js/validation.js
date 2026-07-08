/** 
 * @module validation
 * Contains all physical and geometric validity checks for the instrument configuration.
 * Must ensure strict increase in coordinates and check for non-physical values (NaN, Infinity).
 */

import { almostEqual } from './geometry.js';

/**
 * Validates a complete instrument configuration against physical constraints.
 * Expects config with:
 *   sourceSize (mm), sampleSize (mm), dOs (m), detectorDistance (m),
 *   slits: Array of {id, size (mm), position (m from source), enabled}
 * @param {object} config
 * @returns {{valid: boolean, errors: string[]}}
 */
export function validateConfiguration(config) {
    const errors = [];

    if (!config || typeof config !== 'object') {
        errors.push("Configuration object is required.");
        return { valid: false, errors };
    }

    // --- 1. Aperture Checks (No negative values) ---
    const checkPositive = (value, name) => {
        if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
            errors.push(`${name} must be a finite number.`);
            return false;
        }
        if (value <= 0) {
            errors.push(`${name} must be positive.`);
            return false;
        }
        return true;
    };

    checkPositive(config.sourceSize, "Source size (SO)");
    checkPositive(config.sampleSize, "Sample size (SS)");
    checkPositive(config.dOs, "Source-to-sample distance (dOs)");
    checkPositive(config.detectorDistance, "Detector distance (LSD)");

    // --- 2. Slit checks ---
    const slits = Array.isArray(config.slits) ? config.slits : [];
    for (const slit of slits) {
        if (slit.enabled) {
            if (typeof slit.size !== 'number' || Number.isNaN(slit.size) || !Number.isFinite(slit.size)) {
                errors.push(`Slit ${slit.id || '?'} size must be a finite number.`);
            } else if (slit.size <= 0) {
                errors.push(`Slit ${slit.id || '?'} size must be positive.`);
            }
            if (typeof slit.position !== 'number' || Number.isNaN(slit.position) || !Number.isFinite(slit.position)) {
                errors.push(`Slit ${slit.id || '?'} position must be a finite number.`);
            } else if (slit.position <= 0) {
                errors.push(`Slit ${slit.id || '?'} position must be positive.`);
            }
        }
    }

    // --- 3. Distance Checks (Strictly increasing coordinates) ---
    // Source is at z=0. Slits and sample must have z > 0 and be ordered.
    const enabledSlits = slits.filter(s => s.enabled).sort((a, b) => a.position - b.position);
    let prevZ = 0;
    for (const slit of enabledSlits) {
        if (slit.position <= prevZ + 1e-12) {
            errors.push(`Slit positions must be strictly increasing (${slit.id || '?'} at ${slit.position} is not > ${prevZ}).`);
        }
        prevZ = slit.position;
    }
    // Sample must be downstream of all enabled slits
    if (typeof config.dOs === 'number' && config.dOs <= prevZ + 1e-12) {
        errors.push(`Sample position (dOs=${config.dOs}) must be downstream of all slits.`);
    }

    // --- 4. Physical Validity Checks ---
    if (typeof config.sourceSize === 'number' && typeof config.sampleSize === 'number') {
        if (config.sampleSize > config.sourceSize) {
            errors.push("Sample aperture size (SS) should not exceed source size (SO).");
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
}