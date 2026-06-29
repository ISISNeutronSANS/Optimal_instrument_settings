/**
 * @file app.test.js
 * Unit tests for app.js DOM logic using manual DOM mocks.
 * Only tests exported functions: initApp, updateComputation, runFullComputation.
 */

// Build a minimal DOM mock before importing app.js
function createMockElement(initial = {}) {
    return {
        tagName: initial.tagName || 'div',
        _attrs: {},
        _children: [],
        _listeners: {},
        value: initial.value !== undefined ? initial.value : '',
        checked: false,
        disabled: false,
        innerHTML: '',
        textContent: '',
        className: '',
        style: {},
        dataset: {},
        options: [],
        selectedIndex: 0,
        setAttribute(name, value) { this._attrs[name] = String(value); },
        appendChild(child) { this._children.push(child); return child; },
        addEventListener(event, handler) {
            if (!this._listeners[event]) this._listeners[event] = [];
            this._listeners[event].push(handler);
        },
        click() {
            (this._listeners.click || []).forEach(h => h());
        },
        querySelectorAll() { return []; },
        getAttribute(name) { return this._attrs[name] ?? null; },
        ...initial
    };
}

const mockElements = {};

const ids = [
    'sourceSize', 'sampleSize', 'dOs', 'detectorDistance',
    'slitInputs', 'presetSelect', 'optimizeButton',
    'umbraResult', 'penumbraResult', 'totalWidthResult', 'angularWidthResult',
    'sourceViewAngleResult', 'fluxProxyResult', 'relativeFluxResult', 'scoreResult', 'statusResult',
    'svg-visualization', 'svg-irradiance',
    'slitEnable0', 'slitPos0', 'slitSize0',
    'slitEnable1', 'slitPos1', 'slitSize1',
    'slitEnable2', 'slitPos2', 'slitSize2',
    'slitEnable3', 'slitPos3', 'slitSize3'
];

for (const id of ids) {
    mockElements[id] = createMockElement({ id });
}

// Enhance presetSelect
mockElements.presetSelect.appendChild = function(opt) {
    this.options.push(opt);
    return opt;
};

// Enhance svg-visualization
mockElements['svg-visualization'].setAttribute = function(name, value) {
    this._attrs[name] = String(value);
};

global.document = {
    getElementById(id) { return mockElements[id] || null; },
    createElement(tag) { return createMockElement({ tagName: tag }); },
    createElementNS(ns, tag) { return createMockElement({ tagName: tag }); },
    addEventListener() {},
    readyState: 'complete'
};

// Import app after document is mocked
const app = await import('../js/app.js');

function resetMockElements() {
    for (const id of ids) {
        const el = mockElements[id];
        el.value = '';
        el.checked = false;
        el.disabled = false;
        el.innerHTML = '';
        el.textContent = '';
        el.className = '';
        el._children = [];
        el._listeners = {};
        if (el.options) el.options = [];
    }
}

describe('App DOM Tests', () => {
    beforeEach(() => {
        resetMockElements();
    });

    test('initApp should build slit controls and populate presets', () => {
        app.initApp();
        // Verify slit inputs exist and are populated from DEFAULT_CONFIG (ZOOM_8m)
        expect(document.getElementById('slitEnable0')).not.toBeNull();
        expect(document.getElementById('slitPos0')).not.toBeNull();
        expect(document.getElementById('slitSize0')).not.toBeNull();
        expect(mockElements.presetSelect.options.length).toBeGreaterThan(0);
        expect(mockElements.slitEnable0.checked).toBe(false); // S1 disabled
        expect(mockElements.slitEnable1.checked).toBe(true);  // S2 enabled
        expect(mockElements.slitPos1.value).toBe('4.2');
        expect(mockElements.slitSize1.value).toBe('8');
        expect(mockElements.slitEnable2.checked).toBe(true);  // S3 enabled
        expect(mockElements.slitPos2.value).toBe('6.2');
        expect(mockElements.slitSize2.value).toBe('6');
        expect(mockElements.slitEnable3.checked).toBe(true);  // S4 enabled
        expect(mockElements.slitPos3.value).toBe('7.62');
        expect(mockElements.slitSize3.value).toBe('5');
    });

    test('updateComputation should render results for valid config', () => {
        app.initApp();
        mockElements.sourceSize.value = '10';
        mockElements.sampleSize.value = '5';
        mockElements.dOs.value = '8.34';
        mockElements.detectorDistance.value = '8';
        mockElements.slitEnable0.checked = true;
        mockElements.slitPos0.value = '4.2';
        mockElements.slitSize0.value = '8';
        mockElements.slitEnable1.checked = true;
        mockElements.slitPos1.value = '6.2';
        mockElements.slitSize1.value = '6';
        mockElements.slitEnable2.checked = true;
        mockElements.slitPos2.value = '7.62';
        mockElements.slitSize2.value = '5';
        // Disable S4 to avoid duplicate positions with S3
        mockElements.slitEnable3.checked = false;
        mockElements.slitPos3.value = '0';
        mockElements.slitSize3.value = '0';

        app.updateComputation();

        expect(mockElements.umbraResult.textContent).not.toBe('N/A');
        expect(mockElements.penumbraResult.textContent).not.toBe('N/A');
        expect(mockElements.fluxProxyResult.textContent).not.toBe('N/A');
        expect(mockElements.statusResult.textContent.length).toBeGreaterThan(0);
    });

    test('optimize button should update slit sizes and status', () => {
        app.initApp();
        mockElements.sourceSize.value = '10';
        mockElements.sampleSize.value = '5';
        mockElements.dOs.value = '8';
        mockElements.detectorDistance.value = '8';
        mockElements.slitEnable0.checked = true;
        mockElements.slitPos0.value = '4';
        mockElements.slitSize0.value = '50';

        app.updateComputation();
        mockElements.optimizeButton.click();

        expect(mockElements.statusResult.textContent).toMatch(/ACTION REQUIRED|Optimal/i);
    });

    test('preset change should restore default parameters', () => {
        app.initApp();
        // Tamper with a parameter to confirm the preset change resets it
        mockElements.sourceSize.value = '99';
        app.updateComputation();
        // Trigger the preset change handler (auto-loads the selected preset)
        const changeHandler = mockElements.presetSelect._listeners.change?.[0];
        expect(changeHandler).toBeDefined();
        mockElements.presetSelect.value = 'ZOOM_8m';
        changeHandler();
        // ZOOM_8m source size is 12.0 (see presets.js)
        expect(mockElements.sourceSize.value).toBe('12');
    });

    test('SVG should be populated after computation', () => {
        app.initApp();
        mockElements.sourceSize.value = '10';
        mockElements.sampleSize.value = '5';
        mockElements.dOs.value = '8.34';
        mockElements.detectorDistance.value = '8';
        mockElements.slitEnable0.checked = true;
        mockElements.slitPos0.value = '4.2';
        mockElements.slitSize0.value = '8';

        app.updateComputation();
        const svg = mockElements['svg-visualization'];
        expect(svg._children.length).toBeGreaterThan(0);
        // Irradiance map should also be populated.
        const irr = mockElements['svg-irradiance'];
        expect(irr._children.length).toBeGreaterThan(0);
    });

    test('invalid config should display error in status', () => {
        app.initApp();
        mockElements.sourceSize.value = '-1';
        app.updateComputation();
        expect(mockElements.statusResult.className).toContain('error-message');
    });

    test('runFullComputation returns valid results for a valid config', () => {
        const config = {
            sourceSize: 10,
            sampleSize: 5,
            dOs: 8.34,
            detectorDistance: 8,
            slits: [
                { id: 'S1', enabled: true, position: 4.2, size: 8 },
                { id: 'S2', enabled: true, position: 6.2, size: 6 },
                { id: 'S3', enabled: true, position: 7.62, size: 5 },
                { id: 'S4', enabled: false, position: 0, size: 0 }
            ]
        };
        const res = app.runFullComputation(config);
        expect(res.valid).toBe(true);
        expect(res.results).not.toBeNull();
        expect(typeof res.results.umbra).toBe('number');
        expect(typeof res.results.penumbra).toBe('number');
        expect(typeof res.results.totalWidth).toBe('number');
        expect(typeof res.results.fluxProxy).toBe('number');
        expect(typeof res.results.relativeFlux).toBe('number');
        expect(typeof res.results.score).toBe('number');
        expect(res.errors.length).toBe(0);
    });

    test('runFullComputation returns errors for an invalid config', () => {
        const config = {
            sourceSize: -5,
            sampleSize: 5,
            dOs: 8.34,
            detectorDistance: 8,
            slits: []
        };
        const res = app.runFullComputation(config);
        expect(res.valid).toBe(false);
        expect(res.results).toBeNull();
        expect(res.errors.length).toBeGreaterThan(0);
    });

    test('slit input event delegation should sync state and recompute', () => {
        app.initApp();
        mockElements.sourceSize.value = '10';
        mockElements.sampleSize.value = '5';
        mockElements.dOs.value = '8';
        mockElements.detectorDistance.value = '8';
        app.updateComputation();

        const inputHandler = mockElements.slitInputs._listeners.input?.[0];
        expect(inputHandler).toBeDefined();
        // Simulate input event on slitPos0
        inputHandler({ target: mockElements.slitPos0 });
        expect(mockElements.statusResult.textContent.length).toBeGreaterThan(0);
    });

    test('slit change event delegation should enable/disable inputs', () => {
        app.initApp();
        const changeHandler = mockElements.slitInputs._listeners.change?.[0];
        expect(changeHandler).toBeDefined();
        mockElements.slitEnable0.checked = false;
        changeHandler({ target: mockElements.slitEnable0 });
        expect(mockElements.slitPos0.disabled).toBe(true);
    });

    test('preset change should populate UI and compute results (not N/A)', () => {
        app.initApp();
        const changeHandler = mockElements.presetSelect._listeners.change?.[0];
        expect(changeHandler).toBeDefined();
        mockElements.presetSelect.value = 'ZOOM_8m';
        changeHandler();

        // ZOOM_8m source size is 12.0 (see presets.js)
        expect(mockElements.sourceSize.value).toBe('12');
        expect(mockElements.dOs.value).toBe('8.34');
        expect(mockElements.detectorDistance.value).toBe('8');
        expect(mockElements.dOs.disabled).toBe(true);
        expect(mockElements.detectorDistance.disabled).toBe(true);
        expect(mockElements.statusResult.textContent.length).toBeGreaterThan(0);

        // Results panel must be updated with computed preset values, not 'N/A'.
        expect(mockElements.umbraResult.textContent).not.toBe('N/A');
        expect(mockElements.penumbraResult.textContent).not.toBe('N/A');
        expect(mockElements.totalWidthResult.textContent).not.toBe('N/A');
        expect(mockElements.angularWidthResult.textContent).not.toBe('N/A');
        expect(mockElements.sourceViewAngleResult.textContent).not.toBe('N/A');
        expect(mockElements.fluxProxyResult.textContent).not.toBe('N/A');
        expect(mockElements.relativeFluxResult.textContent).not.toBe('N/A');
        expect(mockElements.scoreResult.textContent).not.toBe('N/A');

        // And the values must match the ZOOM_8m computation.
        expect(mockElements.umbraResult.textContent).toBe('2.0815');
        expect(mockElements.penumbraResult.textContent).toBe('5.7554');
        expect(mockElements.fluxProxyResult.textContent).toBe('8.281145');
    });

    test('switching presets should update the results panel with different values', () => {
        app.initApp();
        const changeHandler = mockElements.presetSelect._listeners.change?.[0];
        expect(changeHandler).toBeDefined();

        // Load ZOOM_4m first and capture its results.
        mockElements.presetSelect.value = 'ZOOM_4m';
        changeHandler();
        const umbra4 = mockElements.umbraResult.textContent;
        const flux4 = mockElements.fluxProxyResult.textContent;
        expect(umbra4).not.toBe('N/A');
        expect(flux4).not.toBe('N/A');
        expect(umbra4).toBe('0.9300'); // ZOOM_4m umbra

        // Now switch to ZOOM_8m — the results must change accordingly.
        mockElements.presetSelect.value = 'ZOOM_8m';
        changeHandler();
        const umbra8 = mockElements.umbraResult.textContent;
        const flux8 = mockElements.fluxProxyResult.textContent;
        expect(umbra8).not.toBe(umbra4);
        expect(flux8).not.toBe(flux4);
        expect(umbra8).toBe('2.0815'); // ZOOM_8m umbra

        // And ZOOM_9.6m gives yet another set of values.
        mockElements.presetSelect.value = 'ZOOM_9.6m';
        changeHandler();
        expect(mockElements.umbraResult.textContent).not.toBe(umbra8);
        expect(mockElements.umbraResult.textContent).not.toBe('N/A');
        expect(mockElements.umbraResult.textContent).toBe('0.7286');
    });

    test('preset change should disable dOs and LSD', () => {
        app.initApp();
        const changeHandler = mockElements.presetSelect._listeners.change?.[0];
        expect(changeHandler).toBeDefined();
        mockElements.presetSelect.value = 'ZOOM_4m';
        changeHandler();

        expect(mockElements.dOs.disabled).toBe(true);
        expect(mockElements.detectorDistance.disabled).toBe(true);
    });

    test('preset change should populate all S1-S4 slit controls', () => {
        app.initApp();
        const changeHandler = mockElements.presetSelect._listeners.change?.[0];
        expect(changeHandler).toBeDefined();
        mockElements.presetSelect.value = 'ZOOM_8m';
        changeHandler();

        // ZOOM_8m should have S1 disabled, S2-S4 enabled
        expect(mockElements.slitEnable0.checked).toBe(false);
        expect(mockElements.slitEnable1.checked).toBe(true);
        expect(mockElements.slitEnable2.checked).toBe(true);
        expect(mockElements.slitEnable3.checked).toBe(true);
        expect(mockElements.slitPos1.value).toBe('4.2');
        expect(mockElements.slitPos2.value).toBe('6.2');
        expect(mockElements.slitPos3.value).toBe('7.62');
    });
});
