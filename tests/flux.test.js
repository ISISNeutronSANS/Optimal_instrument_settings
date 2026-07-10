/** 
 * @file flux.test.js
 * Unit tests for Flux Proxy calculation (from 03_flux_and_phase_space.md).
 */

import { calculateFluxProxy } from '../js/flux.js';

describe('Flux Module Tests', () => {
    // Mock divergences instead of config params
    const mockIdealDivergences = [
        { thetaDeg: 1.0, acceptanceAngle: 1000 } // Example values
    ];

    test('should calculate the flux proxy correctly for ideal settings', () => {
        // calculateFluxProxy returns minTheta * (acceptanceAngle / 1000 * 180 / PI)
        const divergences = [
            { thetaDeg: 0.5, acceptanceAngle: 1000 }
        ];
        const expectedFlux = 0.5 * (1 * 180 / Math.PI);
        const flux = calculateFluxProxy(divergences);
        expect(flux).toBeCloseTo(expectedFlux, 6);
    });

    test('should demonstrate scaling loss when divergences decrease', () => {
        const divClose = [{ thetaDeg: 1.0, acceptanceAngle: 1000 }];
        const divFar = [{ thetaDeg: 0.1, acceptanceAngle: 100 }];

        const fluxClose = calculateFluxProxy(divClose);
        const fluxFar = calculateFluxProxy(divFar);

        expect(fluxFar).toBeLessThan(fluxClose * 0.1);
    });

    test('should be stable for very small apertures', () => {
        const tinyDivergences = [
            { thetaDeg: 0.00001, acceptanceAngle: 0.0005 }
        ];
        const flux = calculateFluxProxy(tinyDivergences);
        expect(Number.isFinite(flux)).toBe(true);
        expect(flux).toBeGreaterThan(0);
    });

    test('calculateFluxProxy should return 0 for invalid or empty inputs', () => {
        expect(calculateFluxProxy(null)).toBe(0);
        expect(calculateFluxProxy([])).toBe(0);
    });
});
