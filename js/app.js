/** 
 * @module app
 * Main application entry point and controller logic.
 * Manages the workflow: Input Change -> Validate -> Compute -> Render Output -> Render SVG.
 */

import { validateConfiguration } from './validation.js';
import { calculateFluxProxy } from './flux.js';
import { evaluateConfiguration, findOptimalSlits } from './optimizer.js';
import { calculateUmbra, calculatePenumbra, calculateBeamWidth, calculateAngularSourceWidth, calculateRMSBeamSize } from './optics.js'; import { presetToConfig } from './presets.js';
import { ZOOM_PRESETS, loadPreset, listPresets } from './presets.js';
import { computeRayDiagram, computeIrradianceProfile } from './visualization.js';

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
        optimizeButton: document.getElementById('optimizeButton'),
    };
}

function getResultElements() {
    return {
        umbra: document.getElementById('umbraResult'),
        penumbra: document.getElementById('penumbraResult'),
        angularSource: document.getElementById('angularSourceResult'),
        BeamWidthAngle: document.getElementById('BeamWidthResult'),
        rmsBeamSize: document.getElementById('rmsBeamSizeResult'),
        fluxProxy: document.getElementById('fluxProxyResult'),
        status: document.getElementById('statusResult'),
        svg: document.getElementById('svg-visualization'),
        svgIrradiance: document.getElementById('svg-irradiance'),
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

    // Auto-load preset when selection changes (no Load button needed)
    if (inputs.presetSelect) {
        inputs.presetSelect.addEventListener('change', () => {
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

    // Render results
    const safeToText = (value, precision = 4) => {
        if (typeof value === 'number' && isFinite(value)) {
            return value.toFixed(precision);
        }
        return 'NA';
    };

    // Compute optics
    let umbraRes = calculateUmbra(currentConfig);
    let penumbraRes = calculatePenumbra(currentConfig);
    let beamWidthRes = calculateBeamWidth(currentConfig);
    let angularRes = calculateAngularSourceWidth(currentConfig);
    let rmsBeamSize = calculateRMSBeamSize(umbraRes.umbra, penumbraRes.penumbra);
    let fluxProxyValue = calculateFluxProxy(umbraRes.allDivergences);
    let evaluation = evaluateConfiguration(currentConfig);
    lastEvaluation = evaluation;

    // Render results
    if (results.umbra && umbraRes) {
        results.umbra.textContent = safeToText(umbraRes.umbra);
    } 
    
    if (results.penumbra && penumbraRes) {
        results.penumbra.textContent = safeToText(penumbraRes.penumbra);

    }
    if (results.rmsBeamSize && rmsBeamSize) results.rmsBeamSize.textContent = safeToText(rmsBeamSize);
    if (results.angularSource && angularRes) results.angularSource.textContent = safeToText(angularRes.angularSourceDeg);
    if (results.BeamWidthAngle && beamWidthRes) results.BeamWidthAngle.textContent = safeToText(beamWidthRes.viewAngleDeg);
    if (results.fluxProxy && fluxProxyValue) results.fluxProxy.textContent = safeToText(fluxProxyValue, 6);
    if (results.status) {
        results.status.textContent = evaluation.optimalStatus;
        results.status.className = 'result-value ' + (evaluation.umbra <= 0.01 ? 'optimal' : 'suboptimal');
    }


    // --- Render Divergence Table ---
    const tableBody = document.getElementById('divergenceTableBody');
    if (tableBody && umbraRes.allDivergences) {
        tableBody.innerHTML = '';
        umbraRes.allDivergences.forEach(d => {
            const row = document.createElement('tr');
            const isMax = d.thetaDeg     === Math.max(...umbraRes.allDivergences.map(x => x.thetaDeg));

            row.innerHTML = `
                <td>${d.id}</td>
                <td>${d.pos.toFixed(3)}</td>
                <td>${d.size.toFixed(3)}</td>
                <td>${d.acceptanceAngleDeg ? d.acceptanceAngleDeg.toFixed(4) : 'N/A'}</td>
                <td style="font-weight: ${isMax ? 'bold' : 'normal'}; color: ${isMax ? 'red' : 'black'}">
                    ${d.thetaDeg === Infinity ? '∞' : d.thetaDeg.toFixed(4)}
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Render SVG
    renderSVGVisualization(currentConfig);
    renderIrradianceMap(currentConfig);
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
        // Re-run optimization check after updateComputation() to get the updated statusFeedback
        // based on the new slit sizes.
        const updatedResult = findOptimalSlits(currentConfig);
        result.statusFeedback = updatedResult.statusFeedback;
    }

    // If the optimizer has a specific feedback message (like "ACTION REQUIRED"), 
    // we should display it if the system is NOT yet optimal.
    const results = getResultElements();
    if (results.status && result.statusFeedback && !result.statusFeedback.startsWith("PASS:")) {
        results.status.textContent = result.statusFeedback;
    }
}

function clearOutput() {
    const results = getResultElements();
    const ids = ['umbra', 'penumbra', 'rmsBeamSize', 'angularSource', 'BeamWidthAngle', 'fluxProxy', 'status'];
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
    if (results.svgIrradiance) results.svgIrradiance.innerHTML = '';
}

// --- SVG Visualization ---
function renderSVGVisualization(config) {
    const svg = document.getElementById('svg-visualization');
    if (!svg) return;
    svg.innerHTML = '';

    const data = computeRayDiagram(config);
    if (!data.constraining) return;

    const svgW = 800;
    const svgH = 400;
    const marginL = 60;
    const marginR = 40;
    const marginT = 20;
    const marginB = 40;
    const drawW = svgW - marginL - marginR;
    const drawH = svgH - marginT - marginB;
    const cy = svgH / 2;

    const zMin = 0;
    const zMax = data.zMax;
    const xMax = data.xMax;
    const xScale = drawH / (2 * xMax);
    const zScale = drawW / (zMax - zMin);

    const toSvgX = (z) => marginL + (z - zMin) * zScale;
    const toSvgY = (x) => cy - x * xScale;

    function createEl(tag, attrs) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) {
            el.setAttribute(k, String(v));
        }
        return el;
    }

    // Background
    svg.appendChild(createEl('rect', { x: 0, y: 0, width: svgW, height: svgH, fill: '#fafafa' }));

    // Axis line
    svg.appendChild(createEl('line', { x1: marginL, y1: cy, x2: svgW - marginR, y2: cy, stroke: '#ccc', 'stroke-width': 1 }));

    // --- Shaded umbra region (between upper/lower umbra rays, source -> detector) ---
    const umbraUpper = data.umbraRays[0];
    const umbraLower = data.umbraRays[1];
    if (umbraUpper && umbraLower) {
        const upToDet = umbraUpper.points.slice(0, 2).concat([{ z: data.zD, x: data.RO - data.thetaMax * data.zD }]);
        const loToDet = umbraLower.points.slice(0, 2).concat([{ z: data.zD, x: -(data.RO - data.thetaMax * data.zD) }]);
        const polyPts = upToDet.map(p => `${toSvgX(p.z)},${toSvgY(p.x)}`).concat(
            loToDet.slice().reverse().map(p => `${toSvgX(p.z)},${toSvgY(p.x)}`)
        ).join(' ');
        svg.appendChild(createEl('polygon', { points: polyPts, fill: '#ffe0b2', 'fill-opacity': 0.4, stroke: 'none' }));
    }

    // --- Apertures ---
    for (const a of data.apertures) {
        const zx = toSvgX(a.z);
        if (a.kind === 'source') {
            svg.appendChild(createEl('line', { x1: zx, y1: toSvgY(data.RO), x2: zx, y2: toSvgY(-data.RO), stroke: '#d32f2f', 'stroke-width': 3 }));
            svg.appendChild(createEl('text', { x: zx, y: toSvgY(-data.RO) - 8, 'text-anchor': 'middle', fill: '#d32f2f', 'font-size': '12px' })).textContent = 'Src';
        } else if (a.kind === 'slit') {
            const half = a.half;
            const yTop = toSvgY(half);
            const yBottom = toSvgY(-half);
            const barLength = 20; 
            //top bar
            svg.appendChild(createEl('line', {
                x1: zx, y1: yTop,
                x2: zx, y2: yTop - barLength,
                stroke: '#1976d2', 'stroke-width': 2
            }));
            // Draw Bottom Bar (extending downwards from the aperture edge)
            svg.appendChild(createEl('line', {
                x1: zx, y1: yBottom,
                x2: zx, y2: yBottom + barLength,
                stroke: '#1976d2', 'stroke-width': 2
            }));
            svg.appendChild(createEl('text', { x: zx, y: yTop - barLength - 8, 'text-anchor': 'middle', fill: '#1976d2', 'font-size': '10px' })).textContent = a.id;
        } else if (a.kind === 'sample') {
            svg.appendChild(createEl('line', { x1: zx, y1: toSvgY(data.RS), x2: zx, y2: toSvgY(-data.RS), stroke: '#388e3c', 'stroke-width': 3 }));
            svg.appendChild(createEl('text', { x: zx, y: toSvgY(-data.RS) - 8, 'text-anchor': 'middle', fill: '#388e3c', 'font-size': '12px' })).textContent = 'Sample';
        } else if (a.kind === 'detector') {
            svg.appendChild(createEl('line', { x1: zx, y1: toSvgY(xMax), x2: zx, y2: toSvgY(-xMax), stroke: '#555', 'stroke-width': 1, 'stroke-dasharray': '4,2' }));
            svg.appendChild(createEl('text', { x: zx, y: toSvgY(-xMax) - 8, 'text-anchor': 'middle', fill: '#555', 'font-size': '12px' })).textContent = 'Det';
        }
    }

    // --- Penumbra rays (source edges -> sample edges -> extended to zMax) ---
    for (const ray of data.penumbraRays) {
        const pts = ray.points.filter(p => Number.isFinite(p.x)).map(p => `${toSvgX(p.z)},${toSvgY(p.x)}`).join(' ');
        svg.appendChild(createEl('polyline', { points: pts, fill: 'none', stroke: '#9c27b0', 'stroke-width': 1, 'stroke-dasharray': '4,3', 'stroke-opacity': 0.7 }));
    }

    // --- Umbra rays (source edges -> constraining slit -> extended to zMax) ---
    for (const ray of data.umbraRays) {
        const pts = ray.points.filter(p => Number.isFinite(p.x)).map(p => `${toSvgX(p.z)},${toSvgY(p.x)}`).join(' ');
        svg.appendChild(createEl('polyline', { points: pts, fill: 'none', stroke: '#ff9800', 'stroke-width': 1.6 }));
    }

    // --- Focus (convergence) point where umbra rays meet ---
    const detX = toSvgX(data.zD);
    if (data.focusVisible && data.focusClamp >= 0 && data.focusClamp <= data.zMax) {
        const fx = toSvgX(data.focusClamp);
        const fy = toSvgY(0);
        svg.appendChild(createEl('line', { x1: fx, y1: fy - 8, x2: fx, y2: fy + 8, stroke: '#e65100', 'stroke-width': 1 }));
        svg.appendChild(createEl('circle', { cx: fx, cy: fy, r: 4, fill: '#e65100', stroke: '#fff', 'stroke-width': 1 }));
        const label = data.focusZ <= 3 * data.zD
            ? `Focus z=${data.focusZ.toFixed(2)}m`
            : `Focus >> ${data.zD.toFixed(1)}m`;
        svg.appendChild(createEl('text', { x: fx, y: fy - 12, 'text-anchor': 'middle', fill: '#e65100', 'font-size': '11px', 'font-weight': 'bold' })).textContent = label;
    } else {
        // Rays effectively parallel (focus at infinity): annotate on the right.
        svg.appendChild(createEl('text', { x: detX, y: marginT + 6, 'text-anchor': 'end', fill: '#e65100', 'font-size': '11px' })).textContent = 'Focus at infinity (parallel)';
    }

    // --- Detector umbra / penumbra extent markers ---
    const umbraEdgeY = toSvgY(data.R_umbra);
    const outerEdgeY = toSvgY(data.R_outer);
    svg.appendChild(createEl('line', { x1: detX - 6, y1: umbraEdgeY, x2: detX + 6, y2: umbraEdgeY, stroke: '#ff9800', 'stroke-width': 1.5 }));
    svg.appendChild(createEl('line', { x1: detX - 6, y1: -umbraEdgeY + 2 * cy, x2: detX + 6, y2: -umbraEdgeY + 2 * cy, stroke: '#ff9800', 'stroke-width': 1.5 }));
    svg.appendChild(createEl('line', { x1: detX - 6, y1: outerEdgeY, x2: detX + 6, y2: outerEdgeY, stroke: '#9c27b0', 'stroke-width': 1.5 }));
    svg.appendChild(createEl('line', { x1: detX - 6, y1: -outerEdgeY + 2 * cy, x2: detX + 6, y2: -outerEdgeY + 2 * cy, stroke: '#9c27b0', 'stroke-width': 1.5 }));

    // --- Z-axis ticks ---
    const ticks = [0, data.dOs, data.zD];
    if (data.focusVisible && data.focusClamp <= data.zD) ticks.push(data.focusClamp);
    for (const z of ticks) {
        const tx = toSvgX(z);
        svg.appendChild(createEl('line', { x1: tx, y1: cy + drawH / 2, x2: tx, y2: cy + drawH / 2 + 5, stroke: '#888', 'stroke-width': 1 }));
        svg.appendChild(createEl('text', { x: tx, y: cy + drawH / 2 + 20, 'text-anchor': 'middle', fill: '#666', 'font-size': '10px' })).textContent = z.toFixed(2) + 'm';
    }

    // --- Legend ---
    const legendX = marginL + 6;
    const legendY = marginT + 14;
    svg.appendChild(createEl('line', { x1: legendX, y1: legendY, x2: legendX + 18, y2: legendY, stroke: '#ff9800', 'stroke-width': 1.6 })).textContent = '';
    svg.appendChild(createEl('text', { x: legendX + 22, y: legendY + 4, fill: '#ff9800', 'font-size': '10px' })).textContent = 'Umbra rays (converge to focus)';
    svg.appendChild(createEl('line', { x1: legendX, y1: legendY + 14, x2: legendX + 18, y2: legendY + 14, stroke: '#9c27b0', 'stroke-width': 1, 'stroke-dasharray': '4,3' }));
    svg.appendChild(createEl('text', { x: legendX + 22, y: legendY + 18, fill: '#9c27b0', 'font-size': '10px' })).textContent = 'Penumbra rays (source \u2192 sample)';
}

// --- Irradiance Map ---
function renderIrradianceMap(config) {
    const svg = document.getElementById('svg-irradiance');
    if (!svg) return;
    svg.innerHTML = '';

    const prof = computeIrradianceProfile(config, 121);
    const { points, R_umbra, R_pen, R_outer, xMax } = prof;
    if (!points.length) return;

    const svgW = 800;
    const svgH = 300;
    const marginL = 60;
    const marginR = 30;
    const marginT = 20;
    const marginB = 50;
    const drawW = svgW - marginL - marginR;
    const drawH = svgH - marginT - marginB;

    const xMin = -xMax;
    const xScale = drawW / (xMax - xMin);
    const yScale = drawH / 1.0; // intensity 0..1
    const toX = (x) => marginL + (x - xMin) * xScale;
    const toY = (i) => marginT + drawH - i * yScale;

    function createEl(tag, attrs) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) {
            el.setAttribute(k, String(v));
        }
        return el;
    }

    // Background
    svg.appendChild(createEl('rect', { x: 0, y: 0, width: svgW, height: svgH, fill: '#fafafa' }));

    // Axes
    svg.appendChild(createEl('line', { x1: marginL, y1: marginT + drawH, x2: marginL + drawW, y2: marginT + drawH, stroke: '#888', 'stroke-width': 1 }));
    svg.appendChild(createEl('line', { x1: marginL, y1: marginT, x2: marginL, y2: marginT + drawH, stroke: '#888', 'stroke-width': 1 }));

    // Gridlines for intensity 0, 0.5, 1
    for (const i of [0, 0.5, 1]) {
        const y = toY(i);
        svg.appendChild(createEl('line', { x1: marginL, y1: y, x2: marginL + drawW, y2: y, stroke: '#ddd', 'stroke-width': 1, 'stroke-dasharray': '2,3' }));
        svg.appendChild(createEl('text', { x: marginL - 6, y: y + 4, 'text-anchor': 'end', fill: '#666', 'font-size': '10px' })).textContent = i.toFixed(1);
    }

    // Shaded umbra band (full intensity region)
    if (R_umbra > 0) {
        const ux0 = toX(-R_umbra);
        const ux1 = toX(R_umbra);
        svg.appendChild(createEl('rect', { x: ux0, y: toY(1), width: ux1 - ux0, height: toY(0) - toY(1), fill: '#ffe0b2', 'fill-opacity': 0.5, stroke: 'none' }));
    }

    // Intensity profile area + curve
    const areaPts = `${toX(points[0].x)},${toY(0)} ` + points.map(p => `${toX(p.x)},${toY(p.intensity)}`).join(' ') + ` ${toX(points[points.length - 1].x)},${toY(0)}`;
    svg.appendChild(createEl('polygon', { points: areaPts, fill: '#1976d2', 'fill-opacity': 0.15, stroke: 'none' }));
    const linePts = points.map(p => `${toX(p.x)},${toY(p.intensity)}`).join(' ');
    svg.appendChild(createEl('polyline', { points: linePts, fill: 'none', stroke: '#1565c0', 'stroke-width': 2 }));

    // Markers for umbra and penumbra edges
    const markLine = (x, color, label) => {
        const sx = toX(x);
        svg.appendChild(createEl('line', { x1: sx, y1: marginT, x2: sx, y2: marginT + drawH, stroke: color, 'stroke-width': 1, 'stroke-dasharray': '3,3' }));
        svg.appendChild(createEl('text', { x: sx, y: marginT - 4, 'text-anchor': 'middle', fill: color, 'font-size': '10px' })).textContent = label;
    };
    if (R_umbra > 0) {
        markLine(-R_umbra, '#e65100', '-R\u2089');
        markLine(R_umbra, '#e65100', 'R\u2089');
    }
    if (R_outer > R_umbra) {
        markLine(-R_outer, '#9c27b0', '-R\u209a');
        markLine(R_outer, '#9c27b0', 'R\u209a');
    }

    // X-axis labels
    const xTicks = [-xMax, -R_outer, -R_umbra, 0, R_umbra, R_outer, xMax].filter(v => Number.isFinite(v));
    for (const x of xTicks) {
        const sx = toX(x);
        svg.appendChild(createEl('line', { x1: sx, y1: marginT + drawH, x2: sx, y2: marginT + drawH + 4, stroke: '#888', 'stroke-width': 1 }));
        svg.appendChild(createEl('text', { x: sx, y: marginT + drawH + 16, 'text-anchor': 'middle', fill: '#666', 'font-size': '9px' })).textContent = x.toFixed(2);
    }

    // Axis titles
    svg.appendChild(createEl('text', { x: marginL + drawW / 2, y: svgH - 8, 'text-anchor': 'middle', fill: '#444', 'font-size': '11px' })).textContent = 'Transverse position x [mm]';
    const yTitle = createEl('text', { x: 14, y: marginT + drawH / 2, 'text-anchor': 'middle', fill: '#444', 'font-size': '11px', transform: `rotate(-90 14 ${marginT + drawH / 2})` });
    yTitle.textContent = 'Irradiance (normalised)';
    svg.appendChild(yTitle);

    // Header summary
    svg.appendChild(createEl('text', { x: marginL, y: 14, fill: '#444', 'font-size': '11px' })).textContent =
        `Detector profile:  R\u2089=${R_umbra.toFixed(3)} mm   R\u209a=${R_pen.toFixed(3)} mm   R_out=${R_outer.toFixed(3)} mm`;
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
    const beamWidthRes = calculateBeamWidth(config);
    const angularRes = calculateAngularSourceWidth(config);
    const fluxProxy = calculateFluxProxy(umbraRes.allDivergences);
    const evaluation = evaluateConfiguration(config);
    const optimized = findOptimalSlits(config);

    return {
        valid: true,
        results: {
            umbra: umbraRes.umbra,
            penumbra: penumbraRes.penumbra,
            angularSourceDeg: angularRes.angularSourceDeg,
            beamWidthDeg: beamWidthRes.viewAngleDeg,
            fluxProxy,
            optimalStatus: evaluation.optimalStatus,
            optimizedSlits: optimized.slitSettings,
            optimizedStatus: optimized.statusFeedback
        },
        errors: []
    };
}
