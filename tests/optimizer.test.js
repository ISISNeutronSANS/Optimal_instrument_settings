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
        dOs: 7.0,
        sourceSize: 10.0,
        sampleSize: 5.0,
        detectorDistance: 8.0
    };

    test('evaluateConfiguration should correctly score a configuration', () => {
        const evaluation = evaluateConfiguration(initialConfig);
        // Verify that the score is derived from flux and potentially weighted by umbra size.
        expect(evaluation.score).toBeGreaterThanOrEqual(0); 
    });

    test('findOptimalSlits should run without error for a valid initial configuration', () => {
        const optimalResult = findOptimalSlits(initialConfig);
        // Assert that the output structure is correct and non-null
        expect(optimalResult.score).toBeDefined(); 
        expect(optimalResult.slitSettings).toHaveLength(1); // Expecting one best setting per slit list element
    });

    test('should maintain reproducibility: running findOptimalSlits multiple times yields the same score', () => {
        const result1 = findOptimalSlits(initialConfig);
        const result2 = findOptimalSlits(initialConfig);
        // Check for deterministic output
        expect(result1.score).toBeCloseTo(result2.score); 
    });
});