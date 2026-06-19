/**
 * Core calculation logic for SANS slit optimizer
 * This module contains pure functions for calculations (no DOM dependencies)
 */

const presets = {
  LARMOR: {
    sourceToSample: 15,
    LS1: 8.3,
    LS2: 4.9,
    LS3: 1.6,
    LS4: 0.22,
    LSD: 4.0
  },
  ZOOM: {
    sourceToSample: 6.9,
    LS1: 6.8,
    LS2: 2.6,
    LS3: 0.6,
    LS4: 0.12,
    LSD: 4.0
  }
};

function toPositive(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return fallback;
  }
  return num;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function nearlyEqual(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

function determineEffectiveSource(input) {
  return {
    name: "S1",
    z: -input.distances.S1,
    height: input.slitHeights.S1
  };
}

function analyzeSlitAcceptances(input) {
  const names = ["S2", "S3", "S4", "SS"];
  const byName = {};
  const positiveAcceptances = [];
  const effectiveSource = determineEffectiveSource(input);
  const sourceHeight = input.slitHeights.S1;
  const sampleAperture = toPositive(input.sampleAperture, sourceHeight);
  const sourceHalf = sourceHeight / 2;
  const sourceToSample = input.distances.S1;

  byName.S1 = {
    name: "S1",
    sourceToSlit: 0,
    divergence: 0,
    acceptance: Infinity,
    targetHalfAtSample: sourceHalf,
    inactive: false,
    inactiveReason: null
  };

  for (const name of names) {
    const slitHeight = name === "SS" ? sampleAperture : input.slitHeights[name];
    const dIs = name === "SS" ? 0 : input.distances[name];
    const sourceToSlit = sourceToSample - dIs;
    const numeratorMm = sourceHalf - slitHeight / 2;
    const targetHalfAtSample = slitHeight / 2 + (dIs * numeratorMm) / Math.max(sourceToSlit, 1e-12);

    if (sourceToSlit <= 0) {
      byName[name] = {
        name,
        sourceToSlit,
        divergence: Infinity,
        acceptance: Infinity,
        targetHalfAtSample: Infinity,
        inactive: true,
        inactiveReason: "upstream-or-reference-slit"
      };
      continue;
    }

    const divergence = numeratorMm <= 0 ? Infinity : (numeratorMm / 1000) / sourceToSlit;
    const inactive = !Number.isFinite(divergence) || divergence <= 0;
    const inactiveReason = inactive ? "non-restrictive-slit" : null;

    byName[name] = {
      name,
      sourceToSlit,
      divergence,
      acceptance: divergence,
      targetHalfAtSample,
      slitHeight,
      inactive,
      inactiveReason
    };

    if (!inactive && Number.isFinite(divergence)) {
      positiveAcceptances.push({ name, value: divergence });
    }
  }

  const limiting =
    positiveAcceptances.length
      ? positiveAcceptances.reduce((best, cur) =>
          cur.value < best.value ? cur : best
        )
      : null;

  return {
    effectiveSource,
    byName,
    activeNames: ["S1"].concat(names.filter((name) => !byName[name].inactive)),
    positiveAcceptances,
    limitingName: limiting ? limiting.name : null,
    limitingValue: limiting ? limiting.value : null
  };
}

function buildApertures(input, slitModel) {
  const items = [
    { name: "S1", z: -input.distances.S1, half: input.slitHeights.S1 / 2 },
    { name: "S2", z: -input.distances.S2, half: input.slitHeights.S2 / 2 },
    { name: "S3", z: -input.distances.S3, half: input.slitHeights.S3 / 2 },
    { name: "S4", z: -input.distances.S4, half: input.slitHeights.S4 / 2 },
    { name: "SS", z: 0, half: toPositive(input.sampleAperture, input.slitHeights.S1) / 2 }
  ];

  return items.filter((ap) => !slitModel.byName[ap.name].inactive);
}

function intervalAtZFromSourcePoint(sourceX, sourceZ, targetZ, apertures) {
  let mMin = -Infinity;
  let mMax = Infinity;

  for (const ap of apertures) {
    const dz = ap.z - sourceZ;
    if (Math.abs(dz) < 1e-12) {
      if (Math.abs(sourceX) > ap.half) {
        return null;
      }
      continue;
    }

    const low = (-ap.half - sourceX) / dz;
    const high = (ap.half - sourceX) / dz;
    const localMin = Math.min(low, high);
    const localMax = Math.max(low, high);

    mMin = Math.max(mMin, localMin);
    mMax = Math.min(mMax, localMax);

    if (mMin > mMax) {
      return null;
    }
  }

  const dzTarget = targetZ - sourceZ;
  const xLow = sourceX + mMin * dzTarget;
  const xHigh = sourceX + mMax * dzTarget;
  return [Math.min(xLow, xHigh), Math.max(xLow, xHigh)];
}

function sweepIntervals(sourceHalf, sourceZ, targetZ, apertures, samples) {
  const intervals = [];
  for (let i = 0; i < samples; i += 1) {
    const t = samples === 1 ? 0 : i / (samples - 1);
    const x0 = -sourceHalf + 2 * sourceHalf * t;
    const interval = intervalAtZFromSourcePoint(x0, sourceZ, targetZ, apertures);
    if (interval) {
      intervals.push(interval);
    }
  }
  return intervals;
}

function unionWidth(intervals) {
  if (!intervals.length) {
    return 0;
  }
  const min = Math.min(...intervals.map((v) => v[0]));
  const max = Math.max(...intervals.map((v) => v[1]));
  return Math.max(0, max - min);
}

function intersectionWidth(intervals) {
  if (!intervals.length) {
    return 0;
  }
  const low = Math.max(...intervals.map((v) => v[0]));
  const high = Math.min(...intervals.map((v) => v[1]));
  return Math.max(0, high - low);
}

function beamEnvelope(intervals) {
  if (!intervals.length) {
    return { min: 0, max: 0 };
  }
  return {
    min: Math.min(...intervals.map((v) => v[0])),
    max: Math.max(...intervals.map((v) => v[1]))
  };
}

function calculate(input) {
  const slitModel = analyzeSlitAcceptances(input);
  const sourceHalf = input.slitHeights.S1 / 2;
  const sourceZ = -input.distances.S1;

  const allApertures = buildApertures(input, slitModel);
  const sampleAperture = toPositive(input.sampleAperture, input.slitHeights.S1);
  const aperturesForSample = allApertures.filter((ap) => ap.name !== "SS");

  const sampleIntervals = sweepIntervals(sourceHalf, sourceZ, 0, aperturesForSample, 121);
  const detectorIntervals = sweepIntervals(
    sourceHalf,
    sourceZ,
    input.LSD,
    allApertures,
    151
  );

  const footprintWidth = unionWidth(sampleIntervals);
  const sampleHeightComputed = footprintWidth;
  const penumbraWidth = unionWidth(detectorIntervals);
  const umbraWidth = intersectionWidth(detectorIntervals);

  const effectiveAngularWidthRad = (penumbraWidth / 1000) / input.LSD;

  const sourceBaselineViewRad = (sourceHalf / 1000) / Math.max(1e-9, input.distances.S1);
  const sourceViewCandidates = slitModel.positiveAcceptances.map((v) => v.value);
  const sourceViewRad =
    sourceViewCandidates.length
      ? Math.min(...sourceViewCandidates)
      : sourceBaselineViewRad;

  const warningCandidates = [
    sourceBaselineViewRad,
    sourceBaselineViewRad,
    slitModel.byName.S2.inactive ? sourceBaselineViewRad : slitModel.byName.S2.acceptance,
    slitModel.byName.S3.inactive ? sourceBaselineViewRad : slitModel.byName.S3.acceptance,
    slitModel.byName.S4.inactive ? sourceBaselineViewRad : slitModel.byName.S4.acceptance,
    slitModel.byName.SS.inactive ? sourceBaselineViewRad : slitModel.byName.SS.acceptance
  ];

  const fluxProxy = footprintWidth * sourceViewRad * input.sourceHeight;
  const warnings = detectCollimationWarnings(input, warningCandidates).concat(
    detectGeometryWarnings(input, {
      sourceViewRad,
      limitingName: slitModel.limitingName,
      umbraWidth,
      sampleAperture
    })
  );

  return {
    footprintWidth,
    sampleHeightComputed,
    umbraWidth,
    penumbraWidth,
    effectiveAngularWidthRad,
    sourceViewRad,
    fluxProxy,
    warnings,
    sourceZ,
    slitModel,
    sampleIntervals,
    detectorIntervals,
    sampleEnvelope: beamEnvelope(sampleIntervals),
    detectorEnvelope: beamEnvelope(detectorIntervals)
  };
}

function detectCollimationWarnings(input, sourceViewCandidates) {
  const eps = 1.02;
  const warnings = [];

  const names = ["Source", "S1", "S2", "S3", "S4", "SS"];
  const vals = sourceViewCandidates;
  const slitDistance = {
    S1: input.distances.S1,
    S2: input.distances.S2,
    S3: input.distances.S3,
    S4: input.distances.S4,
    SS: 0
  };

  function optimalOpeningText(slitName, targetViewRad) {
    const d = slitDistance[slitName];
    if (!d) {
      return null;
    }
    const openingMm = targetViewRad * d * 1000;
    return (
      "Optimal " +
      slitName +
      " opening for balanced illumination: " +
      openingMm.toFixed(2) +
      " mm."
    );
  }

  for (let i = 0; i < vals.length - 1; i += 1) {
    const upstream = vals[i];
    const downstream = vals[i + 1];

    if (upstream < downstream / eps) {
      if (names[i] !== "Source") {
        const txt = optimalOpeningText(names[i], downstream);
        if (txt) {
          warnings.push({ level: "warn", text: txt });
        }
      }
    }

    if (downstream > upstream * eps) {
      const txt = optimalOpeningText(names[i + 1], upstream);
      if (txt) {
        warnings.push({ level: "warn", text: txt });
      }
    }
  }

  return uniqueWarnings(warnings);
}

function detectGeometryWarnings(input, details) {
  const warnings = [];
  const umbraTolMm = 0.1;

  if (details.limitingName !== "SS") {
    warnings.push({
      level: "warn",
      text: "Sample aperture SS is not the limiting angular constraint (theta_min != theta_SS)."
    });
  }

  const zD = input.LSD + input.distances.S1;
  const focusX = input.slitHeights.S1 / 2 - details.sourceViewRad * zD * 1000;
  if (Math.abs(focusX) > umbraTolMm || details.umbraWidth > umbraTolMm) {
    warnings.push({
      level: "warn",
      text: "Detector focus condition violated: x(LSD + d1s) != 0 (umbra at detector should be near 0 mm)."
    });
  }

  return uniqueWarnings(warnings);
}

function uniqueWarnings(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!seen.has(item.text)) {
      seen.add(item.text);
      out.push(item);
    }
  }
  return out;
}

// Export for testing (Node.js/CommonJS)
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    presets,
    toPositive,
    clamp,
    nearlyEqual,
    determineEffectiveSource,
    analyzeSlitAcceptances,
    buildApertures,
    intervalAtZFromSourcePoint,
    sweepIntervals,
    unionWidth,
    intersectionWidth,
    beamEnvelope,
    calculate,
    detectCollimationWarnings,
    detectGeometryWarnings,
    uniqueWarnings
  };
}
