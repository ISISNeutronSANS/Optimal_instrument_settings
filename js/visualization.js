/**
 * @module visualization
 * Pure computation of ray-tracing geometry and detector irradiance profiles.
 * No DOM access — returns plain data objects for the renderer in app.js.
 *
 * Theory (see extracted_MD_files/01_geometry.md, 05_umbra_penumbra.md, 07_algorithms.md):
 *   Ray equation:        x(z) = SO/2 - θ·z          (x in mm, z in m)
 *   Divergence of slit i: θ_i = (SO - S_i) / (2 · position_i)   [mm/m]
 *   Effective divergence: θ_min = min_i θ_i
 *   Umbra radius at det:  R_umbra = |SO/2 - θ_min · zD|,  zD = dOs + LSD
 *   Penumbra radius:      R_pen = LSD · (SO/2) / dOs
 *   Focus (convergence):  z_focus = (SO/2) / θ_min
 */

import { calculateUmbra, calculatePenumbra } from './optics.js';
import { almostEqual, safeDivide, EPS } from './geometry.js';

/**
 * Collects the apertures that constrain beam divergence (enabled slits + sample).
 * @private
 */
function collectConstraints(config) {
    const constraints = [];
    const slits = Array.isArray(config.slits) ? config.slits : [];
    for (const s of slits) {
        if (s && s.enabled && typeof s.size === 'number' && typeof s.position === 'number' &&
            s.size > 0 && s.position > 0) {
            constraints.push({ id: s.id || `S@${s.position}`, size: s.size, position: s.position });
        }
    }
    constraints.push({ id: 'Sample', size: config.sampleSize, position: config.dOs });
    return constraints;
}

/**
 * Computes the effective (minimum) divergence and the constraining aperture.
 * @private
 */
function effectiveDivergence(config, constraints) {
    const { sourceSize } = config;
    let thetaMin = Infinity;
    let constraining = null;
    for (const c of constraints) {
        const theta = safeDivide(sourceSize - c.size, 2 * c.position, Infinity);
        if (theta < thetaMin) {
            thetaMin = theta;
            constraining = c;
        }
    }
    return { thetaMin, constraining };
}

/**
 * Computes the ray-tracing data for the beam trajectory diagram.
 * Returns umbra rays (converging cone from source through the constraining slit),
 * penumbra rays (source edges through sample edges), the focus (convergence) point,
 * aperture positions, and the recommended z/x drawing ranges.
 *
 * @param {object} config - { sourceSize, sampleSize, dOs, detectorDistance, slits }
 * @returns {object} Ray diagram data.
 */
export function computeRayDiagram(config) {
    const { sourceSize, sampleSize, dOs, detectorDistance } = config;
    const RO = sourceSize / 2;            // mm
    const RS = sampleSize / 2;            // mm
    const zD = dOs + detectorDistance;    // m (source -> detector)
    const LSD = detectorDistance;         // m

    const constraints = collectConstraints(config);
    const { thetaMin, constraining } = effectiveDivergence(config, constraints);

    // Focus point where umbra cone converges (x = 0): z_focus = RO / θ_min
    let focusZ = Infinity;
    if (Number.isFinite(thetaMin) && thetaMin > EPS) {
        focusZ = RO / thetaMin; // mm / (mm/m) = m
    }

    // Clamp the displayed focus so the diagram stays readable when θ_min is tiny.
    const focusClamp = Math.min(focusZ, 3 * zD);
    const focusVisible = Number.isFinite(focusClamp) && focusClamp <= 3 * zD;
    const zMax = Math.max(zD, focusVisible ? focusClamp : zD);

    // --- Umbra cone rays (source edge -> constraining slit edge -> extended) ---
    // Upper edge: x(z) = RO - θ_min·z ; Lower edge is the mirror.
    const umbraRays = [];
    if (constraining) {
        const zc = constraining.position;
        const sc = constraining.size / 2;
        const upperPts = [
            { z: 0, x: RO },
            { z: zc, x: sc },
            { z: zMax, x: RO - thetaMin * zMax }
        ];
        const lowerPts = [
            { z: 0, x: -RO },
            { z: zc, x: -sc },
            { z: zMax, x: -(RO - thetaMin * zMax) }
        ];
        umbraRays.push({ id: 'umbra-upper', points: upperPts });
        umbraRays.push({ id: 'umbra-lower', points: lowerPts });
    }

    // --- Penumbra rays (source edges -> sample edges -> extended) ---
    // Four edge-to-edge rays define the penumbra band.
    const penumbraRays = [
        { id: 'pen-inner-top', points: [{ z: 0, x: RO }, { z: dOs, x: RS }, { z: zMax, x: RO + (RS - RO) * zMax / dOs }] },
        { id: 'pen-inner-bot', points: [{ z: 0, x: -RO }, { z: dOs, x: -RS }, { z: zMax, x: -RO + (-RS + RO) * zMax / dOs }] },
        { id: 'pen-outer-top', points: [{ z: 0, x: -RO }, { z: dOs, x: RS }, { z: zMax, x: -RO + (RS + RO) * zMax / dOs }] },
        { id: 'pen-outer-bot', points: [{ z: 0, x: RO }, { z: dOs, x: -RS }, { z: zMax, x: RO + (-RS - RO) * zMax / dOs }] }
    ];

    // --- Apertures along the path ---
    const apertures = [
        { id: 'Source', z: 0, half: RO, kind: 'source' },
        { id: 'Sample', z: dOs, half: RS, kind: 'sample' },
        { id: 'Detector', z: zD, half: null, kind: 'detector' }
    ];
    for (const s of (Array.isArray(config.slits) ? config.slits : [])) {
        if (s && s.enabled && s.size > 0 && s.position > 0) {
            apertures.push({ id: s.id || 'S?', z: s.position, half: s.size / 2, kind: 'slit' });
        }
    }

    // --- Umbra / penumbra radii at detector (documented formulas) ---
    const umbraRes = calculateUmbra(config);
    const penRes = calculatePenumbra(config);
    const R_umbra = umbraRes.umbra;
    const R_pen = penRes.penumbra;
    const R_outer = R_umbra + R_pen;

    // --- Vertical (x) extent for scaling ---
    let xMax = Math.max(RO, RS, R_outer, Math.abs(RO - thetaMin * zMax)) * 1.2 + EPS;
    // Include extended ray excursions so they stay in frame.
    for (const r of [...umbraRays, ...penumbraRays]) {
        for (const p of r.points) {
            if (Number.isFinite(p.x)) xMax = Math.max(xMax, Math.abs(p.x));
        }
    }

    return {
        RO, RS, zD, LSD, dOs,
        thetaMin,
        constraining,
        focusZ,
        focusVisible,
        focusClamp,
        zMax,
        xMax,
        umbraRays,
        penumbraRays,
        apertures,
        R_umbra,
        R_pen,
        R_outer
    };
}

/**
 * Computes the detector irradiance (intensity) profile as a function of
 * transverse position x (mm).
 *
 * Model (trapezoidal pinhole-camera profile):
 *   |x| <= R_umbra                          -> I = 1            (umbra, fully lit)
 *   R_umbra < |x| <= R_umbra + R_pen        -> linear ramp 1 -> 0 (penumbra)
 *   |x| > R_umbra + R_pen                  -> I = 0            (dark)
 *
 * @param {object} config
 * @param {number} [samples=81] - Number of points across the profile.
 * @returns {{points: Array<{x:number, intensity:number}>, R_umbra:number, R_pen:number, R_outer:number, xMax:number}}
 */
export function computeIrradianceProfile(config, samples = 81) {
    const R_umbra = calculateUmbra(config).umbra;
    const R_pen = calculatePenumbra(config).penumbra;
    const R_outer = R_umbra + R_pen;

    // Sample symmetrically across the beam, with a small margin so the dark
    // region is visible on both sides.
    const margin = Math.max(R_outer * 0.15, 1e-6);
    const xMax = R_outer + margin;
    const xMin = -xMax;
    const n = Math.max(3, Math.floor(samples));
    const step = (xMax - xMin) / (n - 1);

    const points = [];
    const penWidth = almostEqual(R_pen, 0, EPS) ? EPS : R_pen;
    for (let i = 0; i < n; i++) {
        const x = xMin + step * i;
        const ax = Math.abs(x);
        let intensity;
        if (ax <= R_umbra) {
            intensity = 1;
        } else if (ax <= R_outer) {
            intensity = (R_outer - ax) / penWidth;
            if (intensity < 0) intensity = 0;
            if (intensity > 1) intensity = 1;
        } else {
            intensity = 0;
        }
        points.push({ x, intensity });
    }

    return { points, R_umbra, R_pen, R_outer, xMax };
}