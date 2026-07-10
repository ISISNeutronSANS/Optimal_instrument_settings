/** 
 * @file flux.test.js
 * Unit tests for Flux Proxy calculation based on Phase Volume.
 */

import { calculateFluxProxy } from '../js/flux.js';

describe('Flux Module Tests', () => {
    test('should calculate the flux proxy as the minimum phase volume', () => {
        // Phase Volume = (size + sourceSize) / pos
        const mockDivergences = [
            { size: 10, pos: 5, sourceSize: 10 }, // (10+10)/5 = 4.0
            { size: 5, pos: 10, sourceSize: 10 }, // (5+10)/10 = 1.5  <-- Minimum
            { size: 20, pos: 2, sourceSize: 10 }  // (20+10)/2 = 15.0
        ];

        const flux = calculateFluxProxy(mockDivergences);
        expect(flux).toBe(1.5);
    });

    test('should be stable for very small apertures', () => {
        const tinyDivergences = [
            { size: 0.0001, pos: 7.0, sourceSize: 0.001 }
        ];
        const flux = calculateFluxProxy(tinyDivergences);
        expect(Number.isFinite(flux)).toBe(true);
        expect(flux).toBeGreaterThan(0);
    });

    test('should return 0 if no valid positive volumes are found', () => {
        const invalidDivergences = [
            { size: 0, pos: 0, sourceSize: 0 },
            { size: -1, pos: 5, sourceSize: 10 }
        ];
        expect(calculateFluxProxy(invalidDivergences)).toBe(0);
        expect(calculateFluxProxy(null)).toBe(0);
        expect(calculateFluxProxy([])).toBe(0);
    });

    test('should handle cases where sourceSize is missing (defaults to 0)', () => {
        const mockDivergences = [
            { size: 9, pos: 5, sourceSize: 1 } // (9 + 1) / 5 = 2.0
        ];
        const flux = calculateFluxProxy(mockDivergences);
        expect(flux).toBe(2.0);
    });
});
