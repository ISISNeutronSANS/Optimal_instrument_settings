/**
 * @file visualization.test.js
 * Unit tests for the pure ray-tracing and irradiance computations in
 * js/visualization.js (see 01_geometry.md, 05_umbra_penumbra.md, 07_algorithms.md).
 */

import { computeRayDiagram, computeIrradianceProfile } from '../js/visualization.js';
import { presetToConfig, loadPreset } from '../js/presets.js';
import { calculateUmbra, calculatePenumbra } from '../js/optics.js';

describe('computeRayDiagram', () => {
    const config = {
        sourceSize: 10.0,
        sampleSize: 5.0,
        dOs: 8.34,
        detectorDistance: 8.0,
        slits: [
            { id: 'S2', size: 8.0, position: 4.2, enabled: true },
            { id: 'S3', size: 6.0, position: 6.2, enabled: true },
            { id: 'S4', size: 5.0, position: 7.62, enabled: true }
        ]
    };

    test('should identify the constraining aperture as the minimum-divergence one', () => {
        const d = computeRayDiagram(config);
        // Divergences (mm/m): S2=(10-8)/(2*4.2)=0.238, S3=(10-6)/(2*6.2)=0.323,
        // S4=(10-5)/(2*7.62)=0.328, Sample=(10-5)/(2*8.34)=0.300. Min = S2.
        expect(d.constraining).not.toBeNull();
        expect(d.constraining.id).toBe('S2');
        expect(d.thetaMin).toBeCloseTo((10 - 8) / (2 * 4.2), 6);
    });

    test('should compute the focus point where the umbra cone converges', () => {
        const d = computeRayDiagram(config);
        // z_focus = RO / θ_min = 5 / 0.238095... = 21 m (beyond detector zD=16.34)
        const expectedFocus = (10 / 2) / ((10 - 8) / (2 * 4.2));
        expect(d.focusZ).toBeCloseTo(expectedFocus, 4);
        expect(d.focusZ).toBeGreaterThan(d.zD); // not yet converged at detector
    });

    test('umbra rays should start at source edges and pass through the constraining slit edges', () => {
        const d = computeRayDiagram(config);
        expect(d.umbraRays).toHaveLength(2);
        const upper = d.umbraRays.find(r => r.id === 'umbra-upper');
        const lower = d.umbraRays.find(r => r.id === 'umbra-lower');
        expect(upper).toBeDefined();
        expect(lower).toBeDefined();
        // Source edge
        expect(upper.points[0]).toEqual({ z: 0, x: 5 });
        expect(lower.points[0]).toEqual({ z: 0, x: -5 });
        // Constraining slit edge (S2 at 4.2 m, size 8 -> half 4)
        expect(upper.points[1]).toEqual({ z: 4.2, x: 4 });
        expect(lower.points[1]).toEqual({ z: 4.2, x: -4 });
    });

    test('umbra rays should be extended beyond the detector to show convergence', () => {
        const d = computeRayDiagram(config);
        const upper = d.umbraRays.find(r => r.id === 'umbra-upper');
        // Last vertex should be at zMax (>= zD), i.e. extended past the detector.
        const last = upper.points[upper.points.length - 1];
        expect(last.z).toBeGreaterThanOrEqual(d.zD);
        expect(last.z).toBeCloseTo(d.zMax, 6);
        // The focus lies on the extended ray: x(zMax) = RO - θ_min * zMax
        expect(last.x).toBeCloseTo(d.RO - d.thetaMin * d.zMax, 6);
    });

    test('penumbra rays should connect source edges to sample edges and extend downstream', () => {
        const d = computeRayDiagram(config);
        expect(d.penumbraRays).toHaveLength(4);
        const innerTop = d.penumbraRays.find(r => r.id === 'pen-inner-top');
        expect(innerTop.points[0]).toEqual({ z: 0, x: 5 });   // +RO
        expect(innerTop.points[1]).toEqual({ z: 8.34, x: 2.5 }); // +RS
        const outerTop = d.penumbraRays.find(r => r.id === 'pen-outer-top');
        expect(outerTop.points[0]).toEqual({ z: 0, x: -5 });  // -RO
        expect(outerTop.points[1]).toEqual({ z: 8.34, x: 2.5 }); // +RS
    });

    test('radii at detector should match the documented umbra/penumbra formulas', () => {
        const d = computeRayDiagram(config);
        expect(d.R_umbra).toBeCloseTo(calculateUmbra(config).umbra, 8);
        expect(d.R_pen).toBeCloseTo(calculatePenumbra(config).penumbra, 8);
        expect(d.R_outer).toBeCloseTo(d.R_umbra + d.R_pen, 8);
    });

    test('aperture list should include source, slits, sample and detector', () => {
        const d = computeRayDiagram(config);
        const kinds = d.apertures.map(a => a.kind);
        expect(kinds).toContain('source');
        expect(kinds).toContain('sample');
        expect(kinds).toContain('detector');
        expect(kinds.filter(k => k === 'slit').length).toBe(3);
    });

    test('when all divergences are equal the focus should sit at the detector', () => {
        // Choose slits matching the ideal linear taper so θ is constant.
        const ideal = {
            sourceSize: 10.0,
            sampleSize: 0.0 + 1e-9, // not used as constraint below
            dOs: 8.0,
            detectorDistance: 8.0,
            slits: [
                { id: 'S2', size: 7.5, position: 4.0, enabled: true }, // θ=(10-7.5)/8=0.3125
                { id: 'S3', size: 5.0, position: 8.0, enabled: true }  // θ=(10-5)/16=0.3125
            ]
        };
        const d = computeRayDiagram(ideal);
        const zD = 16.0;
        const expectedFocus = 5 / 0.3125; // = 16 m == zD
        expect(d.focusZ).toBeCloseTo(zD, 4);
        expect(d.focusZ).toBeCloseTo(expectedFocus, 4);
    });

    test('should handle presets without throwing', () => {
        for (const name of ['ZOOM_4m', 'ZOOM_8m', 'ZOOM_9.6m']) {
            const cfg = presetToConfig(loadPreset(name));
            const d = computeRayDiagram(cfg);
            expect(d.constraining).not.toBeNull();
            expect(d.umbraRays.length).toBe(2);
            expect(d.xMax).toBeGreaterThan(0);
            expect(d.zMax).toBeGreaterThan(0);
        }
    });
});

describe('computeIrradianceProfile', () => {
    const config = {
        sourceSize: 10.0,
        sampleSize: 5.0,
        dOs: 8.34,
        detectorDistance: 8.0,
        slits: [
            { id: 'S2', size: 8.0, position: 4.2, enabled: true },
            { id: 'S3', size: 6.0, position: 6.2, enabled: true },
            { id: 'S4', size: 5.0, position: 7.62, enabled: true }
        ]
    };

    test('should return a symmetric profile about x = 0', () => {
        const { points } = computeIrradianceProfile(config, 121);
        expect(points.length).toBe(121);
        const n = points.length;
        for (let i = 0; i < n; i++) {
            const a = points[i];
            const b = points[n - 1 - i];
            expect(a.x).toBeCloseTo(-b.x, 8);
            expect(a.intensity).toBeCloseTo(b.intensity, 8);
        }
    });

    test('should be flat (I=1) inside the umbra and zero outside the outer radius', () => {
        const { points, R_umbra, R_outer } = computeIrradianceProfile(config, 401);
        // Centre point should be fully illuminated.
        const centre = points.reduce((p, c) => Math.abs(c.x) < Math.abs(p.x) ? c : p);
        expect(centre.intensity).toBeCloseTo(1, 8);
        // Points just inside ±R_umbra should be ~1.
        const inside = points.filter(p => Math.abs(p.x) < R_umbra * 0.95);
        expect(inside.length).toBeGreaterThan(0);
        for (const p of inside) {
            expect(p.intensity).toBeCloseTo(1, 6);
        }
        // Points beyond R_outer must be dark.
        const dark = points.filter(p => Math.abs(p.x) > R_outer * 1.001);
        expect(dark.length).toBeGreaterThan(0);
        for (const p of dark) {
            expect(p.intensity).toBeCloseTo(0, 8);
        }
    });

    test('should ramp monotonically down from 1 to 0 across the penumbra', () => {
        const { points, R_umbra, R_outer } = computeIrradianceProfile(config, 801);
        const ramp = points
            .filter(p => p.x > R_umbra * 0.9 && p.x < R_outer * 1.0)
            .sort((a, b) => a.x - b.x);
        expect(ramp.length).toBeGreaterThan(2);
        for (let i = 1; i < ramp.length; i++) {
            expect(ramp[i].intensity).toBeLessThanOrEqual(ramp[i - 1].intensity + 1e-9);
        }
        expect(ramp[0].intensity).toBeGreaterThan(ramp[ramp.length - 1].intensity);
    });

    test('larger source should produce a wider penumbra (R_pen scales with SO/2)', () => {
        const small = computeIrradianceProfile({ ...config, sourceSize: 10.0 });
        const large = computeIrradianceProfile({ ...config, sourceSize: 20.0 });
        expect(large.R_pen).toBeCloseTo(small.R_pen * 2, 6);
        expect(large.R_outer).toBeGreaterThan(small.R_outer);
    });

    test('profile boundaries should match documented umbra and penumbra radii', () => {
        const prof = computeIrradianceProfile(config, 201);
        expect(prof.R_umbra).toBeCloseTo(calculateUmbra(config).umbra, 8);
        expect(prof.R_pen).toBeCloseTo(calculatePenumbra(config).penumbra, 8);
        expect(prof.R_outer).toBeCloseTo(prof.R_umbra + prof.R_pen, 8);
        expect(prof.xMax).toBeGreaterThan(prof.R_outer);
    });

    test('should not return NaN or Infinity in any sample', () => {
        const { points } = computeIrradianceProfile(config, 101);
        for (const p of points) {
            expect(Number.isFinite(p.x)).toBe(true);
            expect(Number.isFinite(p.intensity)).toBe(true);
            expect(p.intensity).toBeGreaterThanOrEqual(0);
            expect(p.intensity).toBeLessThanOrEqual(1);
        }
    });

    test('presets should produce a valid trapezoidal profile', () => {
        for (const name of ['ZOOM_4m', 'ZOOM_8m', 'ZOOM_9.6m']) {
            const cfg = presetToConfig(loadPreset(name));
            const prof = computeIrradianceProfile(cfg, 201);
            const centre = prof.points.reduce((p, c) => Math.abs(c.x) < Math.abs(p.x) ? c : p);
            expect(centre.intensity).toBeCloseTo(1, 6);
            expect(prof.R_outer).toBeGreaterThan(0);
        }
    });
});