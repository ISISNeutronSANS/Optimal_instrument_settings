/** 
 * @file optimizer.test.js
 * Unit tests for optimization routines (from 04_slit_optimisation.md & 07_algorithms.md).
 */

import { findOptimalSlits, evaluateConfiguration } from '../js/optimizer.js';

describe('Optimizer Module Tests', () => {
    // Setup base parameters
    const initialConfig = {
        source: {},
        slits: [{ id: 'S1', size: 10, position: 2, enabled: true }],
        sample: {},
        detector: {},
        dOs: 7.0,            // Must match units used in optics.js (cm)
        sourceSize: 10.0,    // [m]
        sampleSize: 5.0,     // [m]
        detectorDistance: 8.0 // [m]
    };

    test('evaluateConfiguration should correctly score a configuration and provide optimization feedback', () => {
        const evaluation = evaluateConfiguration(initialConfig);

        // Expected behavior check for new status message
        expect(evaluation.score).toBeGreaterThanOrEqual(0);
        expect(evaluation.optimalStatus).toMatch(/Evaluating|ACTION REQUIRED/); // Expect a verbose required action message
    });

    test('should identify optimal settings when initial umbra is large', () => {
        // Simulate a highly non-ideal configuration (e.g., slit is too big)
        const dramaticallySuboptimalConfig = {
            ...initialConfig,
            slits: [{ id: 'S1', size: 50, position: 2, enabled: true }] // Massive slit -> large Umbra
        };

        // When running the findOptimalSlits on this faulty config, it should return new settings AND a status message.
        const optimalResult = findOptimalSlits(dramaticallySuboptimalConfig);

        expect(optimalResult.slitSettings).toHaveLength(1);
        expect(optimalResult.statusFeedback).toMatch(/ACTION REQUIRED:/); // Expecting action required feedback
    });

    test('should recognize and report optimal conditions if initial umbra is small', () => {
        const nearIdealConfig = {
            ...initialConfig,
            // Using slit settings that are likely to yield a low divergence ratio (approaching optimum)
            slits: [{ id: 'S1', size: 0.5, position: 7.0, enabled: true }]
        };

        const optimalResult = findOptimalSlits(nearIdealConfig);
        // Expecting the special "PASS" status message if it determines conditions are already good.
        expect(optimalResult.statusFeedback).toMatch(/PASS:/i);
    });


    test('should maintain reproducibility: running findOptimalSlits multiple times yields the same score', () => {
        const result1 = findOptimalSlits(initialConfig);
        const result2 = findOptimalSlits(initialConfig);
        // Check for deterministic output, comparing scores is sufficient.
        expect(result1.score).toBeCloseTo(result2.score);
    });
});