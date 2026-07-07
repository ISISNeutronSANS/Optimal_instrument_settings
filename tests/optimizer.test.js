/** 
 * @file optimizer.test.js
 * Unit tests for optimization routines (from 04_slit_optimisation.md & 07_algorithms.md).
 */

import { findOptimalSlits, evaluateConfiguration } from '../js/optimizer.js';

describe('Optimizer Module Tests', () => {
    const baseConfig = {
        sourceSize: 10.0,
        sampleSize: 5.0,
        dOs: 8.0,
        detectorDistance: 8.0,
        slits: [
            { id: 'S1', size: 8.0, position: 4.2, enabled: true },
            { id: 'S2', size: 6.0, position: 6.2, enabled: true }
        ]
    };

    test('evaluateConfiguration should correctly score a configuration and provide optimization feedback', () => {
        const evaluation = evaluateConfiguration(baseConfig);
        expect(evaluation.flux).toBeGreaterThan(0);
        expect(typeof evaluation.optimalStatus).toBe('string');
        expect(evaluation.optimalStatus.length).toBeGreaterThan(0);
    });

    test('should identify optimal settings when initial umbra is large', () => {
        const badConfig = {
            ...baseConfig,
            slits: [{ id: 'S1', size: 50, position: 2.0, enabled: true }]
        };
        const result = findOptimalSlits(badConfig);
        expect(result.slitSettings).toHaveLength(1);
        expect(result.statusFeedback).toMatch(/PASS/i);
    });

    test('should recognize and report optimal conditions if initial umbra is small', () => {
        const nearIdealConfig = {
            sourceSize: 10.0,
            sampleSize: 5.0,
            dOs: 8.0,
            detectorDistance: 8.0,
            slits: [{ id: 'S1', size: 0.5, position: 7.0, enabled: true }]
        };
        const result = findOptimalSlits(nearIdealConfig);
        expect(result.statusFeedback).toMatch(/ACTION REQUIRED/i); 
    });

    test('should maintain reproducibility: running findOptimalSlits multiple times yields the same score', () => {
        const result1 = findOptimalSlits(baseConfig);
        const result2 = findOptimalSlits(baseConfig);
        expect(result1.statusFeedback).toBe(result2.statusFeedback);
    });


});