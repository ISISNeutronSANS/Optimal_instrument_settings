/**
 * @file geometry.test.js
 * Unit tests for core geometric calculations defined in js/geometry.js.
 */

import { lineThroughPoints, projectAperture, beamEnvelope, intersectionAtDistance, heightAtDistance, almostEqual, clamp, safeDivide, mmToM, mToMM, radToDeg, radToMrad } from '../js/geometry.js';

describe('Geometry Module Tests (from 01_geometry.md)', () => {
    test('should correctly calculate a line through two defined points', () => {
        const p1 = { x: 1, z: 0 };
        const p2 = { x: 3, z: 5 };
        const result = lineThroughPoints(p1, p2);
        expect(result.slope).toBeCloseTo(0.4);
        expect(result.intercept).toBeCloseTo(1);
    });

    test('should project aperture size correctly based on distance ratios', () => {
        const halfSize = 5;
        const startZ = 2;
        const endZ = 6.2;
        const projected = projectAperture(halfSize, startZ, endZ);
        expect(projected).toBeCloseTo(5 * (6.2 / 2));
    });

    test('should return same halfSize when startZ is zero', () => {
        const projected = projectAperture(5, 0, 6.2);
        expect(projected).toBe(5);
    });

    test('should calculate the maximum radial extent from a series of points', () => {
        const beamPoints = [
            { z: 1, r: 2 },
            { z: 3, r: 5.5 },
            { z: 6, r: 4 }
        ];
        const envelope = beamEnvelope(beamPoints);
        expect(envelope).toBeCloseTo(5.5);
    });

    test('should calculate the expected focus point (intersection where x=0)', () => {
        const startPoint = { x: 10, z: 0 };
        const slope = -1.0;
        const zAtZero = intersectionAtDistance(startPoint, slope);
        expect(zAtZero).toBeCloseTo(10);
    });

    test('should calculate the expected radius at the detector plane', () => {
        const startPoint = { x: 10, z: 0 };
        const targetZ = 8.0;
        const slope = -1.0;
        const rAtDetector = heightAtDistance(startPoint, slope, targetZ);
        expect(rAtDetector).toBeCloseTo(2);
    });

    test('should use almostEqual for float comparisons', () => {
        expect(almostEqual(0.3, 0.1 + 0.2)).toBe(true);
        expect(almostEqual(1.0, 1.000000000001)).toBe(true);
        expect(almostEqual(1.0, 1.1)).toBe(false);
    });

    test('should throw when line points are invalid', () => {
        expect(() => lineThroughPoints(null, { x: 1, z: 2 })).toThrow(TypeError);
        expect(() => lineThroughPoints({ x: 'a', z: 2 }, { x: 1, z: 2 })).toThrow(TypeError);
    });

    test('should throw when line points have same z', () => {
        expect(() => lineThroughPoints({ x: 1, z: 2 }, { x: 3, z: 2 })).toThrow();
    });

    test('clamp should restrict values to range', () => {
        expect(clamp(5, 0, 10)).toBe(5);
        expect(clamp(-1, 0, 10)).toBe(0);
        expect(clamp(11, 0, 10)).toBe(10);
    });

    test('safeDivide should avoid division by zero', () => {
        expect(safeDivide(10, 0)).toBe(0);
        expect(safeDivide(10, 0, 99)).toBe(99);
        expect(safeDivide(10, 2)).toBe(5);
    });

    test('unit conversion helpers', () => {
        expect(mmToM(1000)).toBe(1);
        expect(mToMM(1)).toBe(1000);
        expect(radToDeg(Math.PI)).toBe(180);
        expect(radToMrad(1)).toBe(1000);
    });

    test('projectAperture should throw for non-finite positions', () => {
        expect(() => projectAperture(5, NaN, 5)).toThrow();
        expect(() => projectAperture(5, 5, Infinity)).toThrow();
    });

    test('beamEnvelope should handle empty array and invalid input', () => {
        expect(beamEnvelope([])).toBe(0);
        expect(() => beamEnvelope(null)).toThrow(TypeError);
    });

    test('intersectionAtDistance should handle zero slope', () => {
        expect(intersectionAtDistance({ x: 0, z: 5 }, 0)).toBe(5);
        expect(intersectionAtDistance({ x: 2, z: 5 }, 0)).toBe(Infinity);
    });

    test('intersectionAtDistance should throw for invalid startPoint', () => {
        expect(() => intersectionAtDistance(null, 1)).toThrow(TypeError);
        expect(() => intersectionAtDistance({ x: 'a', z: 5 }, 1)).toThrow(TypeError);
    });

    test('heightAtDistance should throw for invalid inputs', () => {
        expect(() => heightAtDistance(null, 1, 5)).toThrow(TypeError);
        expect(() => heightAtDistance({ x: 1, z: 2 }, 1, NaN)).toThrow(TypeError);
    });
});