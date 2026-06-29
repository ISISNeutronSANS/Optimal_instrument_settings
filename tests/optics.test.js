/**
 * @file optics.test.js
 * Unit tests for Umbra and Penumbra calculations (from 05_umbra_penumbra.md & 07_algorithms.md).
 */

import { calculateUmbra, calculatePenumbra, calculateDetectorBeamWidth, calculateSourceView, calculateAngularBeamWidth, calculateIdealSlitSize } from '../js/optics.js';

describe('Optics Module Tests', () => {
    const zoom8mParams = {
        sourceSize: 10.0,
        sampleSize: 5.0,
        dOs: 8.34,
        detectorDistance: 8.0,
        slits: [
            { size: 8.0, position: 4.2, enabled: true },
            { size: 6.0, position: 6.2, enabled: true },
            { size: 5.0, position: 7.62, enabled: true }
        ]
    };

    test('should calculate Penumbra radius accurately based on geometry', () => {
        const { penumbra } = calculatePenumbra(zoom8mParams);
        expect(penumbra).toBeCloseTo(8.0 * (5.0 / 8.34), 3);
    });

    test('should calculate Umbra radius when constrained by upstream slits', () => {
        const constrainedParams = {
            sourceSize: 10.0,
            sampleSize: 5.0,
            dOs: 8.0,
            detectorDistance: 8.0,
            slits: [
                { size: 2.0, position: 1.5, enabled: true },
                { size: 8.0, position: 4.0, enabled: true }
            ]
        };
        const { umbra } = calculateUmbra(constrainedParams);
        expect(umbra).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(umbra)).toBe(true);
    });

    test('should correctly calculate the total beam width incorporating sample aperture limits', () => {
        const { totalWidth } = calculateDetectorBeamWidth(zoom8mParams);
        expect(totalWidth).toBeCloseTo(Math.abs(2.5 - 8.0 * ((5.0 + 2.5) / 8.34)), 3);
        expect(totalWidth).toBeGreaterThan(0);
    });

    test('should calculate source view angle in degrees', () => {
        const res = calculateSourceView(zoom8mParams);
        const expectedRad = 2 * Math.atan(0.005 / 8.34);
        expect(res.viewAngleRad).toBeCloseTo(expectedRad, 6);
        expect(res.viewAngleDeg).toBeCloseTo(expectedRad * 180 / Math.PI, 6);
        expect(res.viewAngleMrad).toBeCloseTo(expectedRad * 1000, 6);
    });

    test('should calculate angular beam width in milliradians', () => {
        const res = calculateAngularBeamWidth(zoom8mParams);
        expect(res.angularWidthMrad).toBeCloseTo(0.4762, 3);
    });

    test('calculateIdealSlitSize should return SO when slit is at source', () => {
        expect(calculateIdealSlitSize(10, 16, 0)).toBe(10);
    });

    test('calculateIdealSlitSize should return 0 when slit is at detector', () => {
        expect(calculateIdealSlitSize(10, 16, 16)).toBe(0);
    });

    test('calculateUmbra should throw for invalid inputs', () => {
        expect(() => calculateUmbra({ sourceSize: -1, sampleSize: 5, dOs: 8, detectorDistance: 8 })).toThrow(RangeError);
        expect(() => calculateUmbra({ sourceSize: 'bad', sampleSize: 5, dOs: 8, detectorDistance: 8 })).toThrow(Error);
    });

    test('calculateUmbra with no constraints returns zero', () => {
        const res = calculateUmbra({ sourceSize: 10, sampleSize: 5, dOs: 8, detectorDistance: 8, slits: [] });
        expect(res.umbra).toBe(0);
    });

    test('calculatePenumbra should throw for invalid inputs', () => {
        expect(() => calculatePenumbra({ sourceSize: NaN, sampleSize: 5, dOs: 8, detectorDistance: 8 })).toThrow(Error);
        expect(() => calculatePenumbra({ sourceSize: 10, sampleSize: -1, dOs: 8, detectorDistance: 8 })).toThrow(RangeError);
    });

    test('calculateDetectorBeamWidth should throw for invalid inputs', () => {
        expect(() => calculateDetectorBeamWidth({ sourceSize: 10, sampleSize: 5, dOs: 0, detectorDistance: 8 })).toThrow(RangeError);
        expect(() => calculateDetectorBeamWidth({ sourceSize: 10, sampleSize: 5, dOs: 8, detectorDistance: NaN })).toThrow(Error);
    });

    test('calculateSourceView should throw for invalid inputs', () => {
        expect(() => calculateSourceView({ sourceSize: 10, dOs: -1 })).toThrow(RangeError);
        expect(() => calculateSourceView({ sourceSize: 'bad', dOs: 8 })).toThrow(Error);
    });

    test('calculateAngularBeamWidth should throw for invalid inputs', () => {
        expect(() => calculateAngularBeamWidth({ sourceSize: 0, sampleSize: 5, dOs: 8 })).toThrow(RangeError);
        expect(() => calculateAngularBeamWidth({ sourceSize: 10, sampleSize: 5, dOs: 'bad' })).toThrow(Error);
    });

    test('calculateIdealSlitSize should return 0 for out-of-range slit position', () => {
        expect(calculateIdealSlitSize(10, 16, -1)).toBe(0);
        expect(calculateIdealSlitSize(10, 16, 20)).toBe(0);
        expect(calculateIdealSlitSize(10, -1, 5)).toBe(0);
    });
});