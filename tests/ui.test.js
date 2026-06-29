/**
 * @file ui.test.js
 * Unit tests for user interaction and UI state management.
 * Tests pure logic functions that do not require a browser DOM.
 */

import { runFullComputation } from '../js/app.js';
import { loadPreset, listPresets, presetToConfig } from '../js/presets.js';
import { validateConfiguration } from '../js/validation.js';

describe('UI Integration Tests', () => {
    test('should list all available presets', () => {
        const presets = listPresets();
        expect(presets).toEqual(["ZOOM_4m", "ZOOM_8m", "ZOOM_9.6m"]);
    });

    test('should load ZOOM_8m preset with correct geometry', () => {
        const preset = loadPreset('ZOOM_8m');
        expect(preset).not.toBeNull();
        expect(preset.source.size).toBe(12.0);
        expect(preset.sample.position).toBe(8.34);
        expect(preset.detectorDistance).toBe(8.0);
        expect(preset.slits).toHaveLength(4);
    });

    test('should load ZOOM_4m preset with correct geometry', () => {
        const preset = loadPreset('ZOOM_4m');
        expect(preset).not.toBeNull();
        expect(preset.source.size).toBe(10.0);
        expect(preset.sample.position).toBe(4.14);
        expect(preset.detectorDistance).toBe(4.0);
        expect(preset.slits).toHaveLength(4);
    });

    test('should convert preset to flat config format', () => {
        const preset = loadPreset('ZOOM_8m');
        const config = presetToConfig(preset);
        expect(config.sourceSize).toBe(12.0);
        expect(config.sampleSize).toBe(8.0);
        expect(config.dOs).toBe(8.34);
        expect(config.detectorDistance).toBe(8.0);
        expect(config.slits).toHaveLength(4);
    });

    test('should convert preset to flat config format', () => {
        const preset = loadPreset('ZOOM_4m');
        const config = presetToConfig(preset);
        expect(config.sourceSize).toBe(10.0);
        expect(config.sampleSize).toBe(4.0);
        expect(config.dOs).toBe(4.14);
        expect(config.detectorDistance).toBe(4.0);
        expect(config.slits).toHaveLength(4);
    });


    test('should run full computation for a valid configuration', () => {
        const config = presetToConfig(loadPreset('ZOOM_8m'));
        const result = runFullComputation(config);
        expect(result.valid).toBe(true);
        expect(result.results).not.toBeNull();
        expect(result.results.fluxProxy).toBeGreaterThan(0);
        expect(result.results.relativeFlux).toBeGreaterThan(0);
        expect(result.results.umbra).toBeGreaterThanOrEqual(0);
        expect(result.errors).toHaveLength(0);
    });

    test('should run full computation for a valid configuration', () => {
        const config = presetToConfig(loadPreset('ZOOM_4m'));
        const result = runFullComputation(config);
        expect(result.valid).toBe(true);
        expect(result.results).not.toBeNull();
        expect(result.results.fluxProxy).toBeGreaterThan(0);
        expect(result.results.relativeFlux).toBeGreaterThan(0);
        expect(result.results.umbra).toBeGreaterThanOrEqual(0);
        expect(result.errors).toHaveLength(0);
    });

    test('should run full computation for a valid configuration', () => {
        const config = presetToConfig(loadPreset('ZOOM_9.6m'));
        const result = runFullComputation(config);
        expect(result.valid).toBe(true);
        expect(result.results).not.toBeNull();
        expect(result.results.fluxProxy).toBeGreaterThan(0);
        expect(result.results.relativeFlux).toBeGreaterThan(0);
        expect(result.results.umbra).toBeGreaterThanOrEqual(0);
        expect(result.errors).toHaveLength(0);
    });


    test('should fail validation for invalid configuration', () => {
        const badConfig = {
            sourceSize: -1,
            sampleSize: 5,
            dOs: 8,
            detectorDistance: 8,
            slits: []
        };
        const result = runFullComputation(badConfig);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should return null for unknown preset', () => {
        const preset = loadPreset('UNKNOWN');
        expect(preset).toBeNull();
    });

    test('should validate that preset mutations do not affect original', () => {
        const preset1 = loadPreset('ZOOM_8m');
        const preset2 = loadPreset('ZOOM_8m');
        preset1.source.size = 999;
        expect(preset2.source.size).toBe(12.0);
    });

    test('validateConfiguration should reject non-object config', () => {
        expect(validateConfiguration(null).valid).toBe(false);
        expect(validateConfiguration(undefined).valid).toBe(false);
    });

    test('validateConfiguration should reject NaN and non-finite values', () => {
        const bad = {
            sourceSize: NaN,
            sampleSize: 5,
            dOs: 8,
            detectorDistance: 8,
            slits: []
        };
        expect(validateConfiguration(bad).valid).toBe(false);
    });

    test('validateConfiguration should reject sample larger than source', () => {
        const bad = {
            sourceSize: 5,
            sampleSize: 10,
            dOs: 8,
            detectorDistance: 8,
            slits: []
        };
        const res = validateConfiguration(bad);
        expect(res.valid).toBe(false);
        expect(res.errors.some(e => e.includes('Sample aperture size'))).toBe(true);
    });

    test('validateConfiguration should reject non-increasing slit positions', () => {
        const bad = {
            sourceSize: 10,
            sampleSize: 5,
            dOs: 8,
            detectorDistance: 8,
            slits: [
                { id: 'S1', enabled: true, position: 5, size: 4 },
                { id: 'S2', enabled: true, position: 5, size: 3 }
            ]
        };
        const res = validateConfiguration(bad);
        expect(res.valid).toBe(false);
        expect(res.errors.some(e => e.includes('strictly increasing'))).toBe(true);
    });

    test('validateConfiguration should reject sample upstream of slits', () => {
        const bad = {
            sourceSize: 10,
            sampleSize: 5,
            dOs: 2,
            detectorDistance: 8,
            slits: [
                { id: 'S1', enabled: true, position: 5, size: 4 }
            ]
        };
        const res = validateConfiguration(bad);
        expect(res.valid).toBe(false);
        expect(res.errors.some(e => e.includes('downstream'))).toBe(true);
    });

    test('validateConfiguration should reject invalid slit sizes and positions', () => {
        const bad = {
            sourceSize: 10,
            sampleSize: 5,
            dOs: 8,
            detectorDistance: 8,
            slits: [
                { id: 'S1', enabled: true, position: NaN, size: -1 }
            ]
        };
        const res = validateConfiguration(bad);
        expect(res.valid).toBe(false);
        expect(res.errors.some(e => e.includes('size'))).toBe(true);
        expect(res.errors.some(e => e.includes('position'))).toBe(true);
    });

    test('validateConfiguration should reject negative slit size and position', () => {
        const bad = {
            sourceSize: 10,
            sampleSize: 5,
            dOs: 8,
            detectorDistance: 8,
            slits: [
                { id: 'S1', enabled: true, position: -2, size: -3 }
            ]
        };
        const res = validateConfiguration(bad);
        expect(res.valid).toBe(false);
        expect(res.errors.some(e => e.includes('size must be positive'))).toBe(true);
        expect(res.errors.some(e => e.includes('position must be positive'))).toBe(true);
    });
});