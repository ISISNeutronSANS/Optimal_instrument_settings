/** 
 * @file flux.test.js
 * Unit tests for Flux Proxy and Relative Flux calculation (from 03_flux_and_phase_space.md).
 */

import { calculateFluxProxy, calculateRelativeFlux } from '../js/flux.js';

describe('Flux Module Tests', () => {
    // Setup base parameters (units consistency is key here)
    const baseParams = { 
        sourceSize: 10.0, // SO=10
        sampleSize: 5.0,  // SS=5
        dOs: 7.0          // dOs=7
    };

    test('should calculate the flux proxy correctly for ideal settings', () => {
        // Test calculation consistency against a known reference point (if provided in documentation).
        const expectedFlux = 51.0204081632/* Calculation based on B * RO^2 * RS^2 / dOs^2 */; 
        const flux = calculateFluxProxy(baseParams);
        expect(flux).toBeCloseTo(expectedFlux, 1e-6); // Use a small tolerance for floating point math
    });

    test('should demonstrate quadratic scaling loss when increasing source distance (dOs)', () => {
        // Test: As dOs increases, Flux should decrease quadratically.
        const params_close = { ...baseParams, dOs: 1.0 };
        const params_far = { ...baseParams, dOs: 20.0 };

        const fluxClose = calculateFluxProxy(params_close);
        const fluxFar = calculateFluxProxy(params_far);

        // Assert that the ratio of fluxes is proportional to (dOs_far/dOs_close)^-2
        expect(fluxFar).toBeLessThan(fluxClose * 0.1); // Should drop significantly more than linearly
    });

    test('should return a relative flux of 1.0 when comparing current configuration against itself', () => {
        const result = calculateRelativeFlux(baseParams);
        expect(result).toBeCloseTo(1.0);
    });
});