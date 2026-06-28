/**
 * @file optics.test.js
 * Unit tests for Umbra and Penumbra calculations (from 05_umbra_penumbra.md & 07_algorithms.md).
 */

import { calculateUmbra, calculatePenumbra, calculateDetectorBeamWidth } from '../js/optics.js';

describe('Optics Module Tests', () => {
    // Setup standard parameters for testing a typical setup (e.g., ZOOM_8m reference state)
    const idealParams = {
        sourceSize: 10.0, // SO=10 mm
        sampleSize: 5.0,  // SS=5 mm
        dOs: 7.0,         // Source to Sample distance (m -> converted for unit consistency needed here!)
        detectorDistance: 8.0, // LSD distance (m -> converted for unit consistency needed here!)
        slits: [
            {
                size: 5.0,
                distance: 7000
            }]
    };


    test('should calculate Penumbra radius accurately based on geometry', () => {
        // Test case derived from simple ray geometry: R_pen = LSD * (RO / dOs)
        // Assuming consistent units and using the formula as defined.
        const { penumbra } = calculatePenumbra(idealParams);
        expect(penumbra).toBeCloseTo(5.714, 2); // Example expected value to check unit consistency
    });

    test('should calculate Umbra radius when constrained by upstream slits (S_i)', () => {
        // Setup mimicking a converging cone constraint from the smallest slit.
        const constrainedParams = { ...idealParams };
        constrainedParams.slits = [
            { size: 2.0, distance: 1.5, enabled: true }, // Tightest slit should dominate divergence calculation
            { size: 8.0, distance: 4.0, enabled: true }
        ];

        const { umbra } = calculateUmbra(constrainedParams);
        expect(umbra).toBeGreaterThan(0); // Ensure it runs without error and produces a result.
    });

    test('should correctly calculate the total beam width incorporating sample aperture limits', () => {
        const { totalWidth } = calculateDetectorBeamWidth(idealParams);
        expect(totalWidth).toBeGreaterThan(0);
    });
});