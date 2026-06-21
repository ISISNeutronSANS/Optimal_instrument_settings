/** 
 * @module app
 * Main application entry point and controller logic.
 * Manages the workflow: Input Change -> Validate -> Compute -> Render Output -> Render SVG.
 */

import { validateConfiguration } from './validation.js';
import { calculateFluxProxy, calculateRelativeFlux } from './flux.js';
import { evaluateConfiguration, findOptimalSlits } from './optimizer.js';
import * as presets from './presets.js'; // Import all preset data

/** 
 * Executes the full calculation pipeline based on current input parameters.
 * @param {object} currentConfig - The user-provided configuration.
 * @returns {{valid: boolean, results: object}} An object containing validation status and calculated results.
 */
export function runFullComputation(currentConfig) {
    // Phase 1: Validation
    const validation = validateConfiguration(currentConfig);
    if (!validation.valid) {
        return { valid: false, results: null, errors: validation.errors };
    }

    // Phase 2: Computation (Core Logic)
    // This involves calling the modules in sequence: Optics -> Flux -> Optimization
    const optimizedResults = findOptimalSlits(currentConfig);

    // Calculate final flux metrics based on the best settings found or current settings
    const finalFluxProxy = calculateFluxProxy(currentConfig); 
    const relativeFlux = calculateRelativeFlux(currentConfig);

    return {
        valid: true,
        results: {
            ...optimizedResults,
            flux: finalFluxProxy, // Override with detailed calculation result if needed
            relativeFlux: relativeFlux // Add the relative flux result
        },
        errors: []
    };
}

/** 
 * The main event handler for UI updates.
 * Should be called whenever any input parameter changes (Source, Slit, Sample, Detector).
 * @param {object} newConfig - The latest geometry parameters from the UI.
 */
export function handleInputUpdate(newConfig) {
    const result = runFullComputation(newConfig);

    // Phase 3: Render Output & Visualization
    if (result.valid && result.results) {
        renderResultsPanel(result.results);
        renderSVGVisualization(newConfig, result.results);
    } else {
        clearOutput();
        displayError(result.errors || ["Unknown calculation error."]);
    }
}

/** Placeholder to render results in the DOM (HTML/JS). */
function renderResultsPanel(results) {
    console.log("Rendering Results Panel:", results);
}

/** Placeholder to handle SVG rendering and visualization updates. */
function renderSVGVisualization(config, results) {
    console.log("Rendering Visualization using config:", config);
}

/** Placeholder to clear the display on input change. */
function clearOutput() {
    console.log("Cleared output panel.");
}

/** Placeholder to display validation errors. */
function displayError(errors) {
     console.error("Validation Failed:", errors);
}
