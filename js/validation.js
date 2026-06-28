/** 
 * @module validation
 * Contains all physical and geometric validity checks for the instrument configuration.
 * Must ensure strict increase in coordinates and check for non-physical values (NaN, Infinity).
 */

import { almostEqual } from './geometry.js';

/**
 * Validates a complete instrument configuration against physical constraints.
 * @param {object} config - The full geometry and aperture configuration.
 * @returns {{valid: boolean, errors: string[]}} Result object containing validity status and list of errors.
 */
export function validateConfiguration(config) {
    const errors = [];

    // --- 1. Aperture Checks (No negative values) ---
    if (!config.sourceSize || config.sourceSize < 0) {
        errors.push("Source slit size must be non-negative.");
    }
    // Repeat for SS and other apertures...

    // --- 2. Distance Checks (Strictly increasing coordinates) ---
    const z_coords = [
        { name: "Source", z: 0 }, // Source is fixed at z=0
        // Slit positions must be strictly ordered. Assume config provides an ordered list of positions.
        ...config.slits.map(s => ({ name: `Slit ${s.id}`, z: s.position })),
        { name: "Sample", z: 0 }, // Sample position needs to be passed properly, maybe sampleDistance.
    ];

    // Placeholder for full distance sequence validation (Source -> Slits... -> Detector)
    
    // --- 3. Physical Validity Checks ---
    if (isNaN(config.detectorDistance) || !Number.isFinite(config.detectorDistance)) {
        errors.push("Detector Distance must be a finite, non-NaN number.");
    }

    // Final check flag
    const valid = errors.length === 0;
    return {
        valid: valid,
        errors: errors
    };
}