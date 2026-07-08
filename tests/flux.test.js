/** 
 * @file flux.test.js
 * Unit tests for Flux Proxy calculation (from 03_flux_and_phase_space.md).
 */

import { calculateFluxProxy } from '../js/flux.js';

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

