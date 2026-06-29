/** 
 * @file flux.test.js
 * Unit tests for Flux Proxy and Relative Flux calculation (from 03_flux_and_phase_space.md).
 */

import { calculateFluxProxy, calculateRelativeFlux } from '../js/flux.js';

describe('Flux Module Tests', () => {
    const baseParams = {
        sourceSize: 10.0,
        sampleSize: 5.0,
        dOs: 7.0
    };

    test('should calculate the flux proxy correctly for ideal settings', () => {
        const expectedFlux = 156.25 / 49;
        const flux = calculateFluxProxy(baseParams);
        expect(flux).toBeCloseTo(expectedFlux, 6);
    });

    test('should demonstrate quadratic scaling loss when increasing source distance (dOs)', () => {
        const paramsClose = { ...baseParams, dOs: 1.0 };
        const paramsFar = { ...baseParams, dOs: 20.0 };

        const fluxClose = calculateFluxProxy(paramsClose);
        const fluxFar = calculateFluxProxy(paramsFar);

        expect(fluxFar).toBeLessThan(fluxClose * 0.1);
        expect(fluxFar).toBeCloseTo(fluxClose / 400, 6);
    });

    test('should return a relative flux of 1.0 when sample aperture equals source aperture', () => {
        const unconstrained = { sourceSize: 10.0, sampleSize: 10.0, dOs: 7.0 };
        const result = calculateRelativeFlux(unconstrained);
        expect(result).toBeCloseTo(1.0, 6);
    });

    test('should return lower relative flux when sample aperture is smaller than source', () => {
        const constrained = { sourceSize: 10.0, sampleSize: 2.0, dOs: 7.0 };
        const result = calculateRelativeFlux(constrained);
        expect(result).toBeCloseTo(0.04, 6);
        expect(result).toBeLessThan(1.0);
    });

    test('should be stable for very small apertures', () => {
        const tiny = { sourceSize: 0.001, sampleSize: 0.0005, dOs: 7.0 };
        const flux = calculateFluxProxy(tiny);
        expect(Number.isFinite(flux)).toBe(true);
        expect(flux).toBeGreaterThan(0);
    });

    test('calculateFluxProxy should throw for invalid inputs', () => {
        expect(() => calculateFluxProxy(null)).toThrow(Error);
        expect(() => calculateFluxProxy({ sourceSize: -1, sampleSize: 5, dOs: 7 })).toThrow(RangeError);
    });

    test('calculateRelativeFlux should throw for invalid inputs', () => {
        expect(() => calculateRelativeFlux(null)).toThrow(Error);
    });

    test('calculateRelativeFlux should handle zero reference flux gracefully', () => {
        // reference flux is zero when sourceSize is zero, but that's invalid input.
        // Instead test via explicit reference with tiny values that are technically positive
        const params = { sourceSize: 1e-9, sampleSize: 1e-9, dOs: 1e-9 };
        const res = calculateRelativeFlux(params);
        expect(Number.isFinite(res)).toBe(true);
    });
});