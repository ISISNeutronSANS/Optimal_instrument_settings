/** 
 * @module presets
 * Stores and manages predefined geometric configurations (ZOOM) for quick loading.
 */

/**
 * ZOOM instrument geometry (from 13_instrument_zoom.md).
 * In presets:
 *   source.position = absolute z (for info, not used directly in calcs)
 *   sample.position = dOs (source-to-sample distance in meters)
 *   slit.position   = distance from source in meters
 */

export const ZOOM_PRESETS = {
    "ZOOM_4m": {
        source: { position: 4.2, size: 10.0 },
        slits: [
            { id: 'S1', position: 0, size: 0, enabled: false },
            { id: 'S2', position: 0, size: 10.0, enabled: false },
            { id: 'S3', position: 2.0, size: 8.0, enabled: true },
            { id: 'S4', position: 3.42, size: 6.0, enabled: true }
        ],
        sample: { position: 4.14, size: 5.0 },
        detectorDistance: 4.0,
    },
    "ZOOM_8m": {
        source: { position: 0.0, size: 10.0 },
        slits: [
            { id: 'S1', position: 0, size: 0, enabled: false },
            { id: 'S2', position: 4.2, size: 8.0, enabled: true },
            { id: 'S3', position: 6.2, size: 6.0, enabled: true },
            { id: 'S4', position: 7.62, size: 5.0, enabled: true }
        ],
        sample: { position: 8.34, size: 5.0 },
        detectorDistance: 8.0,
    },
    "ZOOM_9.6m": {
        source: { position: 0.0, size: 10.0 },
        slits: [
            { id: 'S1', position: 0, size: 0, enabled: false },
            { id: 'S2', position: 4.2, size: 8.0, enabled: true },
            { id: 'S3', position: 6.2, size: 6.0, enabled: true },
            { id: 'S4', position: 7.62, size: 5.0, enabled: true }
        ],
        sample: { position: 8.34, size: 5.0 },
        detectorDistance: 9.6,
    }
};

/**
 * Loads a preset by name, returning a deep copy of the configuration object.
 * @param {string} name - The key of the desired preset (e.g., "ZOOM_4m").
 * @returns {object | null} The loaded configuration or null if not found.
 */
export function loadPreset(name) {
    const preset = ZOOM_PRESETS[name];
    if (preset) {
        return JSON.parse(JSON.stringify(preset));
    }
    return null;
}

/**
 * Converts a preset object into the flat config format expected by the calculation engine.
 * @param {object} preset - Preset object from loadPreset().
 * @returns {object} Config with sourceSize, sampleSize, dOs, detectorDistance, slits.
 */
export function presetToConfig(preset) {
    if (!preset) return null;
    return {
        sourceSize: preset.source.size,
        sampleSize: preset.sample.size,
        dOs: preset.sample.position,
        detectorDistance: preset.detectorDistance,
        slits: preset.slits
    };
}

/**
 * Returns a list of available preset names.
 * @returns {string[]}
 */
export function listPresets() {
    return Object.keys(ZOOM_PRESETS);
}