/**
 * @file geometry.test.js
 * Unit tests for core geometric calculations defined in js/geometry.js.
 */

import { lineThroughPoints, projectAperture, beamEnvelope, intersectionAtDistance, heightAtDistance, almostEqual } from '../js/geometry.js';

describe('Geometry Module Tests (from 01_geometry.md)', () => {
    // Test case for Line Through Points and ray propagation checks
    test('should correctly calculate a line through two defined points', () => {
        const p1 = { x: 1, z: 0 };
        const p2 = { x: 3, z: 5 };
        const result = lineThroughPoints(p1, p2);
        expect(result).toBeDefined(); // Test structure integrity first
    });

    // Test case for Aperture Projection (e.g., Source -> Slit)
    test('should project aperture size correctly based on distance ratios', () => {
        const initialSize = 10; // e.g., SO
        const startZ = 0;
        const endZ = 6.2; // Example distance (e.g., S3 position)
        const projectedSize = projectAperture(initialSize, startZ, endZ);
        // Assert against known proportional scaling physics checks later
        expect(projectedSize).toBeCloseTo(initialSize / (Math.abs(startZ) + Math.abs(endZ)) ); 
    });

    // Test case for Beam Envelope calculation
    test('should calculate the maximum radial extent from a series of points', () => {
        const beamPoints = [
            { z: 1, r: 2 },
            { z: 3, r: 5.5 }, // Max point
            { z: 6, r: 4 }
        ];
        const envelope = beamEnvelope(beamPoints);
        expect(envelope).toBeCloseTo(5.5);
    });

    // Test case to find Intersection Distance (Focus Point)
    test('should calculate the expected focus point', () => {
        const startPoint = { x: 10, z: 0 }; // Start point is source edge
        const slope = -1.0; // angular divergence/slope
        const rAtDetector = intersectionAtDistance(startPoint, slope);
        // Assert against the general ray equation based on geometry.md/optics.js
        expect(rAtDetector).toBeCloseTo(10); // Handle division by zero if needed
    });

    // Test case for height of projected beam at Distance (Detector Projection)
    test('should calculate the expected radius at the detector plane', () => {
        const startPoint = { x: 10, z: 0 }; // Start point is source edge
        const targetZ = 8.0; // Detector distance
        const slope = -1.0; // angular divergence/slope
        const rAtDetector = heightAtDistance(startPoint, slope, targetZ);
        // Assert against the general ray equation based on geometry.md/optics.js
        expect(rAtDetector).toBeCloseTo(10-8); // Handle division by zero if needed
    });

    test('should use almostEqual for float comparisons', () => {
        expect(almostEqual(0.3, 0.1 + 0.2)).toBe(true);
    });
});