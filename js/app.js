/** 
 * @module app
 * Main application entry point and controller logic.
 * Manages the workflow: Input Change -> Validate -> Compute -> Render Output -> Render SVG.
 */

import { validateConfiguration } from './validation.js';
import { calculateFluxProxy, calculateRelativeFlux } from './flux.js';
import { evaluateConfiguration, findOptimalSlits } from './optimizer.js';
import { calculateUmbra, calculatePenumbra, calculateDetectorBeamWidth, calculateSourceView, calculateAngularBeamWidth } from './optics.js';
import { presetToConfig } from './presets.js';
import { ZOOM_PRESETS, loadPreset, listPresets } from './presets.js';

// Default configuration
const DEFAULT_CONFIG = {
    sourceSize: 10.0,
    sampleSize: 5.0,
    dOs: 8.34,
    detectorDistance: 8.0,
    slits: [
        { id: 'S1', position: 0.0, size: 10.0, enabled: false },
        { id: 'S2', position: 4.2, size: 8.0, enabled: true },
        { id: 'S3', position: 6.2, size: 6.0, enabled: true },
        { id: 'S4', position: 7.62, size: 5.0, enabled: true }
    ]
};

let currentConfig = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
let lastEvaluation = null;

// --- DOM Element References ---
function getInputs() {
    return {
        sourceSize: document.getElementById('sourceSize'),
        sampleSize: document.getElementById('sampleSize'),
        dOs: document.getElementById('dOs'),
        detectorDistance: document.getElementById('detectorDistance'),
        slitInputs: document.getElementById('slitInputs'),
        presetSelect: document.getElementById('presetSelect'),
        loadPresetButton: document.getElementById('loadPresetButton'),
        optimizeButton: document.getElementById('optimizeButton'),
        resetButton: document.getElementById('resetButton'),
    };
}

function getResultElements() {
    return {
        umbra: document.getElementById('umbraResult'),
        penumbra: document.getElementById('penumbraResult'),
        totalWidth: document.getElementById('totalWidthResult'),
        angularWidth: document.getElementById('angularWidthResult'),
        sourceViewAngle: document.getElementById('sourceViewAngleResult'),
        fluxProxy: document.getElementById('fluxProxyResult'),
        relativeFlux: document.getElementById('relativeFluxResult'),
        score: document.getElementById('scoreResult'),
        status: document.getElementById('statusResult'),
        svg: document.getElementById('svg-visualization'),
    };
}

// --- Initialization ---
export function initApp() {
    buildSlitInputs();
    populatePresetSelect();
    bindEvents();
    loadConfigIntoUI(DEFAULT_CONFIG);
    updateComputation();
}

function buildSlitInputs() {
    const container = document.getElementById('slitInputs');
    if (!container) return;
    // Only generate inputs if they don't already exist in static HTML
    if (document.getElementById('slitEnable0')) return;
    container.innerHTML = '';
    for (let i = 0; i < 4; i++) {
        const div = document.createElement('div');
        div.className = 'slit-control';
        div.dataset.index = i;
        div.innerHTML = `
            <label>Slit S${i + 1}</label>
            <input type="checkbox" id="slitEnable${i}" title="Enable slit">
            <label for="slitPos${i}">Position [m]:</label>
            <input type="number" id="slitPos${i}" value="0" min="0" step="any" disabled>
            <label for="slitSize${i}">Size [mm]:</label>
            <input type="number" id="slitSize${i}" value="0" min="0" step="any" disabled>
        `;
        container.appendChild(div);
    }
}

function populatePresetSelect() {
    const select = document.getElementById('presetSelect');
    if (!select) return;
    select.innerHTML = '';
    for (const name of listPresets()) {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        select.appendChild(opt);
    }
}

function bindEvents() {
    const inputs = getInputs();
    const paramInputs = [inputs.sourceSize, inputs.sampleSize, inputs.dOs, inputs.detectorDistance];
    for (const el of paramInputs) {
        if (el) el.addEventListener('input', updateComputation);
    }

    // Slit input events delegation
    if (inputs.slitInputs) {
        inputs.slitInputs.addEventListener('input', (e) => {
            const target = e.target;
            if (target.id && target.id.startsWith('slit')) {
                const idx = parseInt(target.id.replace(/\D/g, ''), 10);
                if (!isNaN(idx)) syncSlitState(idx);
                updateComputation();
            }
        });
        inputs.slitInputs.addEventListener('change', (e) => {
            const target = e.target;
            if (target.id && target.id.startsWith('slitEnable')) {
                const idx = parseInt(target.id.replace(/\D/g, ''), 10);
                if (!isNaN(idx)) syncSlitState(idx);
                updateComputation();
            }
        });
    }

    if (inputs.loadPresetButton) {
        inputs.loadPresetButton.addEventListener('click', () => {
            const name = inputs.presetSelect.value;
            const preset = loadPreset(name);
            if (preset) {
                const config = presetToConfig(preset);
                loadConfigIntoUI(config);
                // Disable dOs and detectorDistance since preset controls them
                if (inputs.dOs) {
                    inputs.dOs.disabled = true;
                    inputs.dOs.dataset.presetControlled = 'true';
                }
                if (inputs.detectorDistance) {
                    inputs.detectorDistance.disabled = true;
                    inputs.detectorDistance.dataset.presetControlled = 'true';
                }
                updateComputation();
            }
        });
    }

    if (inputs.optimizeButton) {
        inputs.optimizeButton.addEventListener('click', () => {
            runOptimization();
        });
    }

    if (inputs.resetButton) {
        inputs.resetButton.addEventListener('click', () => {
            if (inputs.dOs) {
                inputs.dOs.disabled = false;
                delete inputs.dOs.dataset?.presetControlled;
            }
            if (inputs.detectorDistance) {
                inputs.detectorDistance.disabled = false;
                delete inputs.detectorDistance.dataset?.presetControlled;
            }
            loadConfigIntoUI(DEFAULT_CONFIG);
            updateComputation();
        });
    }
}

function syncSlitState(index) {
    const enabled = document.getElementById(`slitEnable${index}`);
    const pos = document.getElementById(`slitPos${index}`);
    const size = document.getElementById(`slitSize${index}`);
    if (!enabled || !pos || !size) return;
    pos.disabled = !enabled.checked;
    size.disabled = !enabled.checked;
}

function readConfigFromUI() {
    const inputs = getInputs();
    const config = {
        sourceSize: parseFloat(inputs.sourceSize?.value) || 0,
        sampleSize: parseFloat(inputs.sampleSize?.value) || 0,
        dOs: parseFloat(inputs.dOs?.value) || 0,
        detectorDistance: parseFloat(inputs.detectorDistance?.value) || 0,
        slits: []
    };
    for (let i = 0; i < 4; i++) {
        const enabled = document.getElementById(`slitEnable${i}`)?.checked || false;
        const position = parseFloat(document.getElementById(`slitPos${i}`)?.value) || 0;
        const size = parseFloat(document.getElementById(`slitSize${i}`)?.value) || 0;
        config.slits.push({ id: `S${i + 1}`, enabled, position, size });
    }
    return config;
}

function loadConfigIntoUI(config) {
    const inputs = getInputs();
    if (inputs.sourceSize) inputs.sourceSize.value = String(config.sourceSize ?? 10);
    if (inputs.sampleSize) inputs.sampleSize.value = String(config.sampleSize ?? 5);
    if (inputs.dOs) inputs.dOs.value = String(config.dOs ?? 8.34);
    if (inputs.detectorDistance) inputs.detectorDistance.value = String(config.detectorDistance ?? 8);

    // Reset slits
    for (let i = 0; i < 4; i++) {
        const enableEl = document.getElementById(`slitEnable${i}`);
        const posEl = document.getElementById(`slitPos${i}`);
        const sizeEl = document.getElementById(`slitSize${i}`);
        const slit = config.slits?.find(s => s.id === `S${i + 1}`);
        if (enableEl) enableEl.checked = slit ? slit.enabled : false;
        if (posEl) posEl.value = String(slit ? slit.position : 0);
        if (sizeEl) sizeEl.value = String(slit ? slit.size : 0);
        syncSlitState(i);
    }
}

export function updateComputation() {
    currentConfig = readConfigFromUI();
    const validation = validateConfiguration(currentConfig);
    const results = getResultElements();

    if (!validation.valid) {
        clearOutput();
        displayError(validation.errors);
        return;
    }

    // Compute optics
    const umbraRes = calculateUmbra(currentConfig);
    const penumbraRes = calculatePenumbra(currentConfig);
    const beamWidthRes = calculateDetectorBeamWidth(currentConfig);
    const sourceViewRes = calculateSourceView(currentConfig);
    const angularRes = calculateAngularBeamWidth(currentConfig);
    const fluxProxy = calculateFluxProxy(currentConfig);
    const relativeFlux = calculateRelativeFlux(currentConfig);
    const evaluation = evaluateConfiguration(currentConfig);
    lastEvaluation = evaluation;

    // Render results
    if (results.umbra) results.umbra.textContent = umbraRes.umbra.toFixed(4);
    if (results.penumbra) results.penumbra.textContent = penumbraRes.penumbra.toFixed(4);
    if (results.totalWidth) results.totalWidth.textContent = beamWidthRes.totalWidth.toFixed(4);
    if (results.angularWidth) results.angularWidth.textContent = angularRes.angularWidthMrad.toFixed(4);
    if (results.sourceViewAngle) results.sourceViewAngle.textContent = sourceViewRes.viewAngleDeg.toFixed(4);
    if (results.fluxProxy) results.fluxProxy.textContent = fluxProxy.toFixed(6);
    if (results.relativeFlux) results.relativeFlux.textContent = relativeFlux.toFixed(4);
    if (results.score) results.score.textContent = evaluation.score.toFixed(6);
    if (results.status) {
        results.status.textContent = evaluation.optimalStatus;
        results.status.className = 'result-value ' + (evaluation.umbra <= 0.01 ? 'optimal' : 'suboptimal');
    }

    // Render SVG
    renderSVGVisualization(currentConfig, { umbra: umbraRes.umbra, penumbra: penumbraRes.penumbra, totalWidth: beamWidthRes.totalWidth });
}

function runOptimization() {
    const result = findOptimalSlits(currentConfig);
    if (result.slitSettings && result.slitSettings.length > 0) {
        for (const s of result.slitSettings) {
            const idx = parseInt(s.id.replace('S', ''), 10) - 1;
            if (idx >= 0 && idx < 4) {
                const sizeEl = document.getElementById(`slitSize${idx}`);
                if (sizeEl) sizeEl.value = s.size.toFixed(4);
            }
        }
        updateComputation();
    }
    const results = getResultElements();
    if (results.status) results.status.textContent = result.statusFeedback;
}

function clearOutput() {
    const results = getResultElements();
    const ids = ['umbra', 'penumbra', 'totalWidth', 'angularWidth', 'sourceViewAngle', 'fluxProxy', 'relativeFlux', 'score', 'status'];
    for (const id of ids) {
        if (results[id]) results[id].textContent = 'N/A';
    }
}

function displayError(errors) {
    const results = getResultElements();
    if (results.status) {
        results.status.textContent = Array.isArray(errors) ? errors.join('; ') : String(errors);
        results.status.className = 'result-value error-message';
    }
    // Clear SVG
    if (results.svg) results.svg.innerHTML = '';
}

// --- SVG Visualization ---
function renderSVGVisualization(config, results) {
    const svg = document.getElementById('svg-visualization');
    if (!svg) return;
    svg.innerHTML = '';

    const { sourceSize, sampleSize, dOs, detectorDistance, slits } = config;
    const zD = dOs + detectorDistance;
    const enabledSlits = (slits || []).filter(s => s.enabled).sort((a, b) => a.position - b.position);

    // Determine max radial extent for vertical scaling
    const RO = sourceSize / 2;
    const RS = sampleSize / 2;
    // Penumbra at detector
    const penumbra = detectorDistance * (RO / dOs);
    const totalR = Math.max(RO, RS, penumbra, results.totalWidth || 0) * 1.2 + 1;

    // SVG dimensions
    const svgW = 800;
    const svgH = 400;
    const marginL = 60;
    const marginR = 40;
    const marginT = 20;
    const marginB = 40;
    const drawW = svgW - marginL - marginR;
    const drawH = svgH - marginT - marginB;
    const cy = svgH / 2;

    // Scales
    const zMin = 0;
    const zMax = zD;
    const xMax = totalR;
    const xScale = drawH / (2 * xMax);
    const zScale = drawW / (zMax - zMin);

    const toSvgX = (z) => marginL + (z - zMin) * zScale;
    const toSvgY = (x) => cy - x * xScale;

    // Helper to create SVG element
    function createEl(tag, attrs) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) {
            el.setAttribute(k, String(v));
        }
        return el;
    }

    // Background
    svg.appendChild(createEl('rect', { x: 0, y: 0, width: svgW, height: svgH, fill: '#fafafa' }));

    // Axis lines
    svg.appendChild(createEl('line', { x1: marginL, y1: cy, x2: svgW - marginR, y2: cy, stroke: '#ccc', 'stroke-width': 1 }));

    // Source
    const sx = toSvgX(0);
    svg.appendChild(createEl('line', { x1: sx, y1: toSvgY(RO), x2: sx, y2: toSvgY(-RO), stroke: '#d32f2f', 'stroke-width': 3 }));
    svg.appendChild(createEl('text', { x: sx, y: toSvgY(-RO) - 8, 'text-anchor': 'middle', fill: '#d32f2f', 'font-size': '12px' })).textContent = 'Src';

    // Slits
    for (const slit of enabledSlits) {
        const zx = toSvgX(slit.position);
        const half = slit.size / 2;
        svg.appendChild(createEl('line', { x1: zx, y1: toSvgY(half), x2: zx, y2: toSvgY(-half), stroke: '#1976d2', 'stroke-width': 2 }));
        svg.appendChild(createEl('text', { x: zx, y: toSvgY(-half) - 8, 'text-anchor': 'middle', fill: '#1976d2', 'font-size': '10px' })).textContent = slit.id;
    }

    // Sample
    const smX = toSvgX(dOs);
    svg.appendChild(createEl('line', { x1: smX, y1: toSvgY(RS), x2: smX, y2: toSvgY(-RS), stroke: '#388e3c', 'stroke-width': 3 }));
    svg.appendChild(createEl('text', { x: smX, y: toSvgY(-RS) - 8, 'text-anchor': 'middle', fill: '#388e3c', 'font-size': '12px' })).textContent = 'Sample';

    // Detector
    const detX = toSvgX(zD);
    svg.appendChild(createEl('line', { x1: detX, y1: toSvgY(xMax), x2: detX, y2: toSvgY(-xMax), stroke: '#555', 'stroke-width': 1, 'stroke-dasharray': '4,2' }));
    svg.appendChild(createEl('text', { x: detX, y: toSvgY(-xMax) - 8, 'text-anchor': 'middle', fill: '#555', 'font-size': '12px' })).textContent = 'Det';

    // Beam envelope (from source through most restrictive slit)
    // Find the constraining aperture (minimum divergence)
    const constraints = enabledSlits.map(s => ({ size: s.size, position: s.position }));
    constraints.push({ size: sampleSize, position: dOs });
    let minDiv = Infinity;
    let constraining = null;
    for (const c of constraints) {
        const div = (sourceSize - c.size) / (2 * c.position);
        if (div < minDiv) {
            minDiv = div;
            constraining = c;
        }
    }

    if (constraining) {
        // Upper edge from source +RO to constraint top, then to detector
        const z1 = 0, z2 = constraining.position, z3 = zD;
        const x1 = RO, x2 = constraining.size / 2, x3 = RO / 2 - minDiv * zD;
        svg.appendChild(createEl('polyline', { points: `${toSvgX(z1)},${toSvgY(x1)} ${toSvgX(z2)},${toSvgY(x2)} ${toSvgX(z3)},${toSvgY(x3)}`, fill: 'none', stroke: '#ff9800', 'stroke-width': 1.5 }));
        svg.appendChild(createEl('polyline', { points: `${toSvgX(z1)},${toSvgY(-x1)} ${toSvgX(z2)},${toSvgY(-x2)} ${toSvgX(z3)},${toSvgY(-x3)}`, fill: 'none', stroke: '#ff9800', 'stroke-width': 1.5 }));
    }

    // Penumbra lines (source through sample edges)
    svg.appendChild(createEl('line', { x1: sx, y1: toSvgY(RO), x2: smX, y2: toSvgY(RS), stroke: '#9c27b0', 'stroke-width': 1, 'stroke-dasharray': '3,3' }));
    svg.appendChild(createEl('line', { x1: sx, y1: toSvgY(-RO), x2: smX, y2: toSvgY(-RS), stroke: '#9c27b0', 'stroke-width': 1, 'stroke-dasharray': '3,3' }));

    // Detector penumbra extent
    const penTop = toSvgY(penumbra);
    const penBot = toSvgY(-penumbra);
    svg.appendChild(createEl('line', { x1: detX - 5, y1: penTop, x2: detX + 5, y2: penTop, stroke: '#9c27b0', 'stroke-width': 1 }));
    svg.appendChild(createEl('line', { x1: detX - 5, y1: penBot, x2: detX + 5, y2: penBot, stroke: '#9c27b0', 'stroke-width': 1 }));

    // Z-axis labels
    const ticks = [0, dOs, zD];
    for (const z of ticks) {
        const tx = toSvgX(z);
        svg.appendChild(createEl('line', { x1: tx, y1: cy + drawH / 2, x2: tx, y2: cy + drawH / 2 + 5, stroke: '#888', 'stroke-width': 1 }));
        svg.appendChild(createEl('text', { x: tx, y: cy + drawH / 2 + 20, 'text-anchor': 'middle', fill: '#666', 'font-size': '10px' })).textContent = z.toFixed(2) + 'm';
    }
}

// Auto-init when DOM is ready
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }
}

/**
 * Pure computation pipeline without DOM side effects.
 * Useful for testing and headless usage.
 * @param {object} config
 * @returns {{valid: boolean, results: object|null, errors: string[]}}
 */
export function runFullComputation(config) {
    const validation = validateConfiguration(config);
    if (!validation.valid) {
        return { valid: false, results: null, errors: validation.errors };
    }
    const umbraRes = calculateUmbra(config);
    const penumbraRes = calculatePenumbra(config);
    const beamWidthRes = calculateDetectorBeamWidth(config);
    const sourceViewRes = calculateSourceView(config);
    const angularRes = calculateAngularBeamWidth(config);
    const fluxProxy = calculateFluxProxy(config);
    const relativeFlux = calculateRelativeFlux(config);
    const evaluation = evaluateConfiguration(config);
    const optimized = findOptimalSlits(config);

    return {
        valid: true,
        results: {
            umbra: umbraRes.umbra,
            penumbra: penumbraRes.penumbra,
            totalWidth: beamWidthRes.totalWidth,
            angularWidthMrad: angularRes.angularWidthMrad,
            sourceViewDeg: sourceViewRes.viewAngleDeg,
            fluxProxy,
            relativeFlux,
            score: evaluation.score,
            optimalStatus: evaluation.optimalStatus,
            optimizedSlits: optimized.slitSettings,
            optimizedStatus: optimized.statusFeedback
        },
        errors: []
    };
}
