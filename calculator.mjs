const DEFAULT_SOURCE_SAMPLES = 801;
const DEFAULT_PROFILE_BINS = 501;
const EPSILON = 1e-12;

export const INSTRUMENT_PRESETS = {
  LOQ: {
    name: 'LOQ',
    sourceToSample: 15.1,
    slit1Distance: 9.5,
    slit2Distance: 4.25,
    slit3Distance: 0.75,
    slit4Distance: 0.2,
    detectorDistance: 4.0,
    sourceHeight: 40,
    slit1Height: 20,
    slit2Height: 12,
    slit3Height: 8,
    slit4Height: 12,
    sampleHeight: 10,
    notes: 'LOQ preset uses practical seed geometry for a straight-through slit model. Distances are editable and should be tuned to the active LOQ configuration.',
  },
  LARMOR: {
    name: 'LARMOR',
    sourceToSample: 25.3,
    slit1Distance: 15.4805,
    slit2Distance: 4.987,
    slit3Distance: 1.244,
    slit4Distance: 0.46,
    detectorDistance: 4.406,
    sourceHeight: 40,
    slit1Height: 20,
    slit2Height: 12,
    slit3Height: 8,
    slit4Height: 12,
    sampleHeight: 10,
    notes: 'Source, sample and detector distances come from the public Mantid LARMOR definition. Slit distances are editable seed values inferred from available instrument monitor locations.',
  },
  ZOOM: {
    name: 'ZOOM',
    sourceToSample: 17.3635,
    slit1Distance: 9.0535,
    slit2Distance: 3.8315,
    slit3Distance: 1.4765,
    slit4Distance: 0.0415,
    detectorDistance: 3.41058,
    sourceHeight: 40,
    slit1Height: 20,
    slit2Height: 12,
    slit3Height: 8,
    slit4Height: 12,
    sampleHeight: 10,
    notes: 'Source, sample and detector distances come from the public Mantid ZOOM definition. Slit distances are editable seed values inferred from available instrument monitor locations.',
  },
};

function toNumber(value) {
  return Number.parseFloat(value);
}

function buildConfig(input) {
  return {
    instrument: input.instrument,
    sourceToSample: toNumber(input.sourceToSample),
    slit1Distance: toNumber(input.slit1Distance),
    slit2Distance: toNumber(input.slit2Distance),
    slit3Distance: toNumber(input.slit3Distance),
    slit4Distance: toNumber(input.slit4Distance),
    detectorDistance: toNumber(input.detectorDistance),
    sourceHeight: toNumber(input.sourceHeight),
    slit1Height: toNumber(input.slit1Height),
    slit2Height: toNumber(input.slit2Height),
    slit3Height: toNumber(input.slit3Height),
    slit4Height: toNumber(input.slit4Height),
    sampleHeight: toNumber(input.sampleHeight),
  };
}

export function validateConfig(input) {
  const config = buildConfig(input);
  const numericEntries = Object.entries(config).filter(([key]) => key !== 'instrument');

  for (const [key, value] of numericEntries) {
    if (!Number.isFinite(value) || value <= 0) {
      return { ok: false, error: `${key} must be a positive number.` };
    }
  }

  if (!(config.sourceToSample > config.slit1Distance && config.slit1Distance > config.slit2Distance && config.slit2Distance > config.slit3Distance)) {
    return {
      ok: false,
      error: 'Upstream slit distances must satisfy source-to-sample > LS1 > LS2 > LS3 > 0.',
    };
  }

  if (!(config.detectorDistance > config.slit4Distance)) {
    return {
      ok: false,
      error: 'The detector distance LSD must be larger than the downstream slit distance LS4.',
    };
  }

  return { ok: true, config };
}

function buildApertures(config, includeSlit4 = false) {
  const apertures = [
    { name: 'Source', z: -config.sourceToSample * 1000, halfWidth: config.sourceHeight / 2 },
    { name: 'Slit 1', z: -config.slit1Distance * 1000, halfWidth: config.slit1Height / 2 },
    { name: 'Slit 2', z: -config.slit2Distance * 1000, halfWidth: config.slit2Height / 2 },
    { name: 'Slit 3', z: -config.slit3Distance * 1000, halfWidth: config.slit3Height / 2 },
  ];

  if (includeSlit4) {
    apertures.push({ name: 'Slit 4', z: config.slit4Distance * 1000, halfWidth: config.slit4Height / 2 });
  }

  return apertures;
}

function buildBeamlineComponents(config, detectorHalfWidth) {
  return [
    { name: 'Source', z: -config.sourceToSample * 1000, halfWidth: config.sourceHeight / 2, kind: 'source' },
    { name: 'Slit 1', z: -config.slit1Distance * 1000, halfWidth: config.slit1Height / 2, kind: 'slit' },
    { name: 'Slit 2', z: -config.slit2Distance * 1000, halfWidth: config.slit2Height / 2, kind: 'slit' },
    { name: 'Slit 3', z: -config.slit3Distance * 1000, halfWidth: config.slit3Height / 2, kind: 'slit' },
    { name: 'Sample', z: 0, halfWidth: config.sampleHeight / 2, kind: 'sample' },
    { name: 'Slit 4', z: config.slit4Distance * 1000, halfWidth: config.slit4Height / 2, kind: 'slit' },
    { name: 'Detector', z: config.detectorDistance * 1000, halfWidth: detectorHalfWidth, kind: 'detector' },
  ];
}

function sourceAcceptance(apertures, sourceSamples = DEFAULT_SOURCE_SAMPLES) {
  const source = apertures[0];
  const sourceMin = -source.halfWidth;
  const sourceMax = source.halfWidth;
  const samples = Math.max(3, sourceSamples | 1);
  const step = (sourceMax - sourceMin) / (samples - 1);
  const records = [];

  for (let index = 0; index < samples; index += 1) {
    const x0 = sourceMin + index * step;
    let mMin = -Infinity;
    let mMax = Infinity;

    for (let apertureIndex = 1; apertureIndex < apertures.length; apertureIndex += 1) {
      const aperture = apertures[apertureIndex];
      const dz = aperture.z - source.z;
      mMin = Math.max(mMin, (-aperture.halfWidth - x0) / dz);
      mMax = Math.min(mMax, (aperture.halfWidth - x0) / dz);
    }

    if (mMax - mMin > EPSILON) {
      records.push({ x0, mMin, mMax });
    }
  }

  return { sourceZ: source.z, sourceStep: step, records };
}

function angularStats(records, sourceStep) {
  if (!records.length) {
    return {
      phaseSpaceArea: 0,
      minSlope: 0,
      maxSlope: 0,
      fullAngle: 0,
      rmsSlope: 0,
    };
  }

  let area = 0;
  let slopeMoment1 = 0;
  let slopeMoment2 = 0;
  let minSlope = Infinity;
  let maxSlope = -Infinity;

  for (const record of records) {
    const dm = record.mMax - record.mMin;
    area += sourceStep * dm;
    slopeMoment1 += sourceStep * 0.5 * (record.mMax ** 2 - record.mMin ** 2);
    slopeMoment2 += sourceStep * ((record.mMax ** 3 - record.mMin ** 3) / 3);
    minSlope = Math.min(minSlope, record.mMin);
    maxSlope = Math.max(maxSlope, record.mMax);
  }

  const meanSlope = slopeMoment1 / area;
  const meanSlope2 = slopeMoment2 / area;
  const variance = Math.max(meanSlope2 - meanSlope ** 2, 0);

  return {
    phaseSpaceArea: area,
    minSlope,
    maxSlope,
    fullAngle: Math.atan(maxSlope) - Math.atan(minSlope),
    rmsSlope: Math.sqrt(variance),
  };
}

function intensityProfile(acceptance, planeZ, profileBins = DEFAULT_PROFILE_BINS) {
  const projectionDistance = planeZ - acceptance.sourceZ;
  const records = acceptance.records
    .map((record) => ({
      minX: record.x0 + record.mMin * projectionDistance,
      maxX: record.x0 + record.mMax * projectionDistance,
    }))
    .filter((record) => record.maxX - record.minX > EPSILON);

  if (!records.length) {
    return {
      xs: [],
      intensity: [],
      minX: 0,
      maxX: 0,
      peak: 0,
      supportWidth: 0,
      umbraWidth: 0,
      meanWidthAngle: 0,
    };
  }

  const minX = Math.min(...records.map((record) => record.minX));
  const maxX = Math.max(...records.map((record) => record.maxX));
  const padding = Math.max((maxX - minX) * 0.05, 0.25);
  const start = minX - padding;
  const end = maxX + padding;
  const bins = Math.max(51, profileBins | 1);
  const step = (end - start) / (bins - 1);
  const xs = Array.from({ length: bins }, (_, index) => start + index * step);
  const intensity = new Array(bins).fill(0);
  const density = acceptance.sourceStep / projectionDistance;

  for (const record of records) {
    let first = Math.max(0, Math.floor((record.minX - start) / step));
    let last = Math.min(bins - 1, Math.ceil((record.maxX - start) / step));
    for (let index = first; index <= last; index += 1) {
      const x = xs[index];
      if (x >= record.minX - EPSILON && x <= record.maxX + EPSILON) {
        intensity[index] += density;
      }
    }
  }

  const peak = Math.max(...intensity);
  const supportThreshold = peak * 1e-6;
  const umbraThreshold = peak * 0.995;
  const support = xs.filter((_, index) => intensity[index] > supportThreshold);
  const umbra = xs.filter((_, index) => intensity[index] >= umbraThreshold);

  return {
    xs,
    intensity,
    minX,
    maxX,
    peak,
    supportWidth: support.length ? support[support.length - 1] - support[0] : 0,
    umbraWidth: umbra.length ? umbra[umbra.length - 1] - umbra[0] : 0,
  };
}

function deriveDetectorLimitingRays(acceptance, planeZ) {
  const projectionDistance = planeZ - acceptance.sourceZ;
  const projected = acceptance.records
    .map((record) => ({
      x0: record.x0,
      mMin: record.mMin,
      mMax: record.mMax,
      minX: record.x0 + record.mMin * projectionDistance,
      maxX: record.x0 + record.mMax * projectionDistance,
    }))
    .filter((record) => record.maxX - record.minX > EPSILON);

  if (!projected.length) {
    return {
      penumbra: [],
      umbra: [],
      hasUmbra: false,
    };
  }

  let penumbraLower = projected[0];
  let penumbraUpper = projected[0];
  let umbraLower = projected[0];
  let umbraUpper = projected[0];

  for (const record of projected) {
    if (record.minX < penumbraLower.minX) {
      penumbraLower = record;
    }
    if (record.maxX > penumbraUpper.maxX) {
      penumbraUpper = record;
    }
    if (record.minX > umbraLower.minX) {
      umbraLower = record;
    }
    if (record.maxX < umbraUpper.maxX) {
      umbraUpper = record;
    }
  }

  const hasUmbra = umbraUpper.maxX - umbraLower.minX > EPSILON;

  return {
    penumbra: [
      { label: 'Penumbra lower', side: 'lower', x0: penumbraLower.x0, m: penumbraLower.mMin, detectorX: penumbraLower.minX },
      { label: 'Penumbra upper', side: 'upper', x0: penumbraUpper.x0, m: penumbraUpper.mMax, detectorX: penumbraUpper.maxX },
    ],
    umbra: hasUmbra
      ? [
          { label: 'Umbra lower', side: 'lower', x0: umbraLower.x0, m: umbraLower.mMin, detectorX: umbraLower.minX },
          { label: 'Umbra upper', side: 'upper', x0: umbraUpper.x0, m: umbraUpper.mMax, detectorX: umbraUpper.maxX },
        ]
      : [],
    hasUmbra,
  };
}

function widthToAngularWidth(widthMm, distanceM) {
  return distanceM > 0 ? widthMm / (distanceM * 1000) : 0;
}

export function calculateBeamline(input) {
  const validation = validateConfig(input);
  if (!validation.ok) {
    return validation;
  }

  const config = validation.config;
  const sampleAcceptance = sourceAcceptance(buildApertures(config, false));
  const detectorAcceptance = sourceAcceptance(buildApertures(config, true));

  const sampleProfile = intensityProfile(sampleAcceptance, 0);
  const detectorProfile = intensityProfile(detectorAcceptance, config.detectorDistance * 1000);
  const sampleStats = angularStats(sampleAcceptance.records, sampleAcceptance.sourceStep);
  const detectorStats = angularStats(detectorAcceptance.records, detectorAcceptance.sourceStep);
  const detectorRays = deriveDetectorLimitingRays(detectorAcceptance, config.detectorDistance * 1000);
  const detectorHalfWidth = Math.max(
    Math.abs(detectorProfile.minX),
    Math.abs(detectorProfile.maxX),
    config.sampleHeight / 2,
    EPSILON,
  );

  return {
    ok: true,
    config,
    sample: {
      penumbraWidth: sampleProfile.supportWidth,
      umbraWidth: sampleProfile.umbraWidth,
      angularView: sampleStats.fullAngle,
      rmsAngularView: sampleStats.rmsSlope,
      fluxProxy: sampleStats.phaseSpaceArea,
      sampleIlluminationFraction: config.sampleHeight > 0 ? sampleProfile.supportWidth / config.sampleHeight : 0,
      profile: sampleProfile,
    },
    detector: {
      penumbraWidth: detectorProfile.supportWidth,
      umbraWidth: detectorProfile.umbraWidth,
      fullAngularWidth: detectorStats.fullAngle,
      rmsAngularWidth: detectorStats.rmsSlope,
      beamAngularWidthFromSize: widthToAngularWidth(detectorProfile.supportWidth, config.detectorDistance),
      profile: detectorProfile,
    },
    geometry: {
      sourceZ: -config.sourceToSample * 1000,
      detectorZ: config.detectorDistance * 1000,
      components: buildBeamlineComponents(config, detectorHalfWidth),
      detectorRays,
    },
  };
}
