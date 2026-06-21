/** 
 * @module presets
 * Stores and manages predefined geometric configurations (ZOOM) for quick loading.
 */

/**
 * Defines the structure for a geometry configuration object.
 * @typedef {object} GeometryConfig
 * @property {object} source - Source parameters.
 * @property {Array<object>} slits - Array of slit objects [{size: number, position: number, enabled: boolean}].
 * @property {object} sample - Sample parameters (SS).
 * @property {number} detectorDistance - The LSD distance for the detector plane.
 */

/**
 * Global object mapping preset names to their geometry configurations.
 * Populated based exclusively on 13_instrument_zoom.md.
 * @type {Object.<string, GeometryConfig>}
 */
export const ZOOM_PRESETS = {
    // Placeholder structure for presets (e.g., defined in 13_instrument_zoom.md)
    "ZOOM_4m": {
        source: {},
        slits: [],
        sample: {},
        detectorDistance: 4.0,
    },
    "ZOOM_8m": {
        source: {},
        slits: [],
        sample: {},
        detectorDistance: 8.0,
    },
    "ZOOM_9.6m": {
        source: {},
        slits: [],
        sample: {},
        detectorDistance: 9.6,
    }
    // Add more presets as documented...
};

/**
 * Loads a preset by name, updating the internal state or returning the configuration object.
 * @param {string} name - The key of the desired preset (e.g., "ZOOM_4m").
 * @returns {GeometryConfig | null} The loaded configuration or null if not found.
 */
export function loadPreset(name) {
    if (ZOOM_PRESETS[name]) {
        console.log(\`Loaded preset: \${name}\`);
        return ZOOM_PRESETS[name];
    } else {
        console.error(\`Unknown preset name: \${name}\`);
        return null;
    }
}