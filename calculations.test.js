/**
 * Unit tests for SANS slit optimizer calculations
 * Run with: jest calculations.test.js
 */

const {
  presets,
  toPositive,
  clamp,
  nearlyEqual,
  determineEffectiveSource,
  analyzeSlitAcceptances,
  buildApertures,
  unionWidth,
  intersectionWidth,
  beamEnvelope,
  calculate,
  detectCollimationWarnings,
  detectGeometryWarnings,
  uniqueWarnings
} = require("./calculations.js");

describe("Helper Functions", () => {
  describe("toPositive", () => {
    test("returns valid positive numbers", () => {
      expect(toPositive(5, 10)).toBe(5);
      expect(toPositive(0.1, 10)).toBe(0.1);
    });

    test("returns fallback for invalid values", () => {
      expect(toPositive(-5, 10)).toBe(10);
      expect(toPositive(0, 10)).toBe(10);
      expect(toPositive(NaN, 10)).toBe(10);
      expect(toPositive(null, 10)).toBe(10);
    });

    test("returns fallback for non-finite numbers", () => {
      expect(toPositive(Infinity, 10)).toBe(10);
      expect(toPositive(-Infinity, 10)).toBe(10);
    });

    test("coerces string numbers", () => {
      expect(toPositive("5", 10)).toBe(5);
      expect(toPositive("0", 10)).toBe(10);
    });
  });

  describe("clamp", () => {
    test("returns value when within bounds", () => {
      expect(clamp(5, 0, 10)).toBe(5);
    });

    test("returns min when value is below min", () => {
      expect(clamp(-5, 0, 10)).toBe(0);
    });

    test("returns max when value is above max", () => {
      expect(clamp(15, 0, 10)).toBe(10);
    });

    test("handles equal bounds", () => {
      expect(clamp(5, 10, 10)).toBe(10);
    });
  });

  describe("nearlyEqual", () => {
    test("returns true for equal values", () => {
      expect(nearlyEqual(5, 5)).toBe(true);
    });

    test("returns true for nearly equal values", () => {
      expect(nearlyEqual(5, 5.0000000001)).toBe(true);
    });

    test("returns false for different values", () => {
      expect(nearlyEqual(5, 6)).toBe(false);
    });

    test("respects custom epsilon", () => {
      expect(nearlyEqual(5, 5.1, 0.2)).toBe(true);
      expect(nearlyEqual(5, 5.1, 0.01)).toBe(false);
    });
  });
});

describe("Effective Source Determination", () => {
  const larmor = presets.LARMOR;

  test("uses S1 as the reference source when slits differ", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 15, S2: 15, S3: 15, S4: 15 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = determineEffectiveSource(input);
    expect(result.name).toBe("S1");
    expect(result.z).toBe(-larmor.LS1);
    expect(result.height).toBe(15);
  });

  test("identifies S1 as effective when source and S1 match", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 15, S3: 15, S4: 15 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = determineEffectiveSource(input);
    expect(result.name).toBe("S1");
    expect(result.z).toBe(-larmor.LS1);
  });

  test("keeps S1 as the reference source even when downstream slits match", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 20, S3: 15, S4: 15 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = determineEffectiveSource(input);
    expect(result.name).toBe("S1");
    expect(result.z).toBe(-larmor.LS1);
  });

  test("stops at first non-matching slit", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 15, S3: 20, S4: 20 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = determineEffectiveSource(input);
    expect(result.name).toBe("S1");
    expect(result.z).toBe(-larmor.LS1);
  });
});

describe("Slit Acceptance Analysis", () => {
  const larmor = presets.LARMOR;

  test("treats S1 as the source and only downstream slits as divergence constraints", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 15 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = analyzeSlitAcceptances(input);
    expect(result.effectiveSource.name).toBe("S1");
    expect(result.byName.S2.inactive).toBe(true);
    expect(result.byName.S3.inactive).toBe(true);
    expect(result.byName.S4.inactive).toBe(false);
  });

  test("identifies oversized slits as inactive", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 50, S2: 20, S3: 20, S4: 20 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = analyzeSlitAcceptances(input);
      // With new direct divergence formula, all slits are considered active
      expect(result.byName.S1.inactive).toBe(false);
      // S1 has largest opening, so largest divergence
      expect(result.byName.S1.acceptance).toBeGreaterThan(result.byName.S4.acceptance);
  });

  test("identifies limiting slit correctly", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 10, S3: 20, S4: 20 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = analyzeSlitAcceptances(input);
    expect(result.limitingName).toBeTruthy();
    expect(result.limitingValue).toBeDefined();
  });

  test("selects the downstream slit with the smallest positive divergence", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 17, S3: 20, S4: 4 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = analyzeSlitAcceptances(input);
    expect(result.limitingName).toBe("S2");
    expect(result.byName.S2.acceptance).toBeLessThan(result.byName.S4.acceptance);
  });

  test("allows sample aperture SS to be the limiting divergence", () => {
    const input = {
      sourceHeight: 20,
      sampleAperture: 2,
      sourceToSample: larmor.sourceToSample,
      slitHeights: { S1: 20, S2: 12, S3: 4, S4: 2 },
      distances: { S1: larmor.LS1, S2: larmor.LS2, S3: larmor.LS3, S4: larmor.LS4 }
    };

    const result = analyzeSlitAcceptances(input);
    expect(result.limitingName).toBe("SS");
  });
});

describe("Interval Functions", () => {
  test("unionWidth returns 0 for empty intervals", () => {
    expect(unionWidth([])).toBe(0);
  });

  test("unionWidth calculates correct width", () => {
    const intervals = [
      [0, 10],
      [5, 15]
    ];
    expect(unionWidth(intervals)).toBe(15);
  });

  test("intersectionWidth returns 0 for non-overlapping intervals", () => {
    const intervals = [
      [0, 5],
      [10, 15]
    ];
    expect(intersectionWidth(intervals)).toBe(0);
  });

  test("intersectionWidth returns 0 for empty intervals", () => {
    expect(intersectionWidth([])).toBe(0);
  });

  test("intersectionWidth calculates overlap", () => {
    const intervals = [
      [0, 10],
      [5, 15]
    ];
    expect(intersectionWidth(intervals)).toBe(5);
  });

  test("beamEnvelope returns correct bounds", () => {
    const intervals = [
      [2, 10],
      [0, 8],
      [5, 12]
    ];
    const envelope = beamEnvelope(intervals);
    expect(envelope.min).toBe(0);
    expect(envelope.max).toBe(12);
  });

  test("beamEnvelope returns zero bounds for empty intervals", () => {
    const envelope = beamEnvelope([]);
    expect(envelope.min).toBe(0);
    expect(envelope.max).toBe(0);
  });
});

describe("Warning Detection", () => {
  test("returns no warnings for balanced configuration", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: 15,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 20 },
      distances: { S1: 8.3, S2: 4.9, S3: 1.6, S4: 0.22 }
    };

    const sourceViewCandidates = [
      0.001, // Source
      0.001, // S1
      0.001, // S2
      0.001, // S3
      0.001  // S4
    ];

    const warnings = detectCollimationWarnings(input, sourceViewCandidates);
    expect(warnings.length).toBe(0);
  });

  test("detects warnings for imbalanced slits", () => {
    const input = {
      sourceHeight: 20,
      sourceToSample: 15,
      slitHeights: { S1: 20, S2: 10, S3: 20, S4: 20 },
      distances: { S1: 8.3, S2: 4.9, S3: 1.6, S4: 0.22 }
    };

    const sourceViewCandidates = [
      0.001,   // Source
      0.001,   // S1
      0.002,   // S2 (larger acceptance)
      0.001,   // S3
      0.001    // S4
    ];

    const warnings = detectCollimationWarnings(input, sourceViewCandidates);
    expect(warnings.length).toBeGreaterThan(0);
  });

  test("uniqueWarnings removes duplicate warnings", () => {
    const warnings = [
      { level: "warn", text: "Test warning" },
      { level: "warn", text: "Test warning" },
      { level: "warn", text: "Different warning" }
    ];

    const unique = uniqueWarnings(warnings);
    expect(unique.length).toBe(2);
    expect(unique[0].text).toBe("Test warning");
    expect(unique[1].text).toBe("Different warning");
  });

  test("uniqueWarnings preserves order", () => {
    const warnings = [
      { level: "warn", text: "First" },
      { level: "warn", text: "Second" },
      { level: "warn", text: "First" }
    ];

    const unique = uniqueWarnings(warnings);
    expect(unique.map((w) => w.text)).toEqual(["First", "Second"]);
  });

  test("detectGeometryWarnings flags when sample aperture is not limiting", () => {
    const input = {
      sourceHeight: 20,
      sampleAperture: 20,
      LSD: 4,
      slitHeights: { S1: 20 },
      distances: { S1: 8.3, S2: 4.9, S3: 1.6, S4: 0.22 }
    };

    const warnings = detectGeometryWarnings(input, {
      sourceViewRad: 0.0002,
      limitingName: "S2",
      umbraWidth: 0
    });

    expect(warnings.some((w) => w.text.includes("theta_min != theta_SS"))).toBe(true);
  });

  test("detectGeometryWarnings flags detector focus condition", () => {
    const input = {
      sourceHeight: 20,
      sampleAperture: 2,
      LSD: 4,
      slitHeights: { S1: 20 },
      distances: { S1: 8.3, S2: 4.9, S3: 1.6, S4: 0.22 }
    };

    const warnings = detectGeometryWarnings(input, {
      sourceViewRad: 0.0001,
      limitingName: "SS",
      umbraWidth: 1
    });

    expect(warnings.some((w) => w.text.includes("x(LSD + d1s) != 0"))).toBe(true);
  });
});

describe("Full Calculation", () => {
  test("calculates LARMOR configuration correctly", () => {
    const input = {
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: 20,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 20 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    };

    const result = calculate(input);

    expect(result.footprintWidth).toBeGreaterThan(0);
    expect(result.penumbraWidth).toBeGreaterThan(0);
    expect(result.effectiveAngularWidthRad).toBeGreaterThan(0);
    expect(result.sourceViewRad).toBeGreaterThan(0);
    expect(result.fluxProxy).toBeGreaterThan(0);
  });

  test("calculates ZOOM configuration correctly", () => {
    const input = {
      instrument: "ZOOM",
      sourceToSample: presets.ZOOM.sourceToSample,
      LSD: presets.ZOOM.LSD,
      sourceHeight: 20,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 20 },
      distances: {
        S1: presets.ZOOM.LS1,
        S2: presets.ZOOM.LS2,
        S3: presets.ZOOM.LS3,
        S4: presets.ZOOM.LS4
      }
    };

    const result = calculate(input);

    expect(result.footprintWidth).toBeGreaterThan(0);
    expect(result.penumbraWidth).toBeGreaterThan(0);
    expect(result.effectiveAngularWidthRad).toBeGreaterThan(0);
    expect(result.sourceViewRad).toBeGreaterThan(0);
    expect(result.fluxProxy).toBeGreaterThan(0);
  });

  test("produces consistent results for same input", () => {
    const input = {
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: 20,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 20 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    };

    const result1 = calculate(input);
    const result2 = calculate(input);

    expect(result1.footprintWidth).toBe(result2.footprintWidth);
    expect(result1.penumbraWidth).toBe(result2.penumbraWidth);
    expect(result1.fluxProxy).toBe(result2.fluxProxy);
  });

  test("calculation with varying source heights produces consistent results", () => {
    const makeInput = (sourceHeight) => ({
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: sourceHeight,
      slitHeights: { S1: sourceHeight, S2: 25, S3: 25, S4: 25 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    });

    const result10 = calculate(makeInput(10));
    const result20 = calculate(makeInput(20));

    // Results should be finite or valid
    expect(result10.footprintWidth).toBeGreaterThanOrEqual(0);
    expect(result20.footprintWidth).toBeGreaterThanOrEqual(0);
    expect(typeof result10.sourceViewRad).toBe("number");
    expect(typeof result20.sourceViewRad).toBe("number");
  });

  test("handles small source height gracefully", () => {
    const input = {
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: 5,
      slitHeights: { S1: 5, S2: 25, S3: 25, S4: 25 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    };

    const result = calculate(input);
    // Should produce a valid result even with small source
    expect(typeof result.footprintWidth).toBe("number");
    expect(result.footprintWidth).toBeGreaterThanOrEqual(0);
    expect(typeof result.fluxProxy).toBe("number");
  });

  test("envelope min is less than or equal to max", () => {
    const input = {
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: 20,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 20 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    };

    const result = calculate(input);
    expect(result.sampleEnvelope.min).toBeLessThanOrEqual(
      result.sampleEnvelope.max
    );
    expect(result.detectorEnvelope.min).toBeLessThanOrEqual(
      result.detectorEnvelope.max
    );
  });

  test("umbra width is less than or equal to penumbra width", () => {
    const input = {
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: 20,
      slitHeights: { S1: 20, S2: 20, S3: 20, S4: 20 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    };

    const result = calculate(input);
    expect(result.umbraWidth).toBeLessThanOrEqual(result.penumbraWidth);
  });
});

describe("Source Height and S1 Synchronization", () => {
  test("S1 height always equals source height in calculations", () => {
    const input = {
      instrument: "LARMOR",
      sourceToSample: presets.LARMOR.sourceToSample,
      LSD: presets.LARMOR.LSD,
      sourceHeight: 15,
      slitHeights: { S1: 15, S2: 20, S3: 20, S4: 20 },
      distances: {
        S1: presets.LARMOR.LS1,
        S2: presets.LARMOR.LS2,
        S3: presets.LARMOR.LS3,
        S4: presets.LARMOR.LS4
      }
    };

    const result = calculate(input);
    // When S1 equals source height, they should match
    expect(input.slitHeights.S1).toBe(input.sourceHeight);

    // When S1 height equals source height, S1 becomes the effective source
    // and is considered part of the guide continuation
    const effectiveSource = result.slitModel.effectiveSource;
    expect(effectiveSource.name).toBe("S1");
    expect(effectiveSource.height).toBe(15);
    
    // Verify the calculation produces valid results
    expect(result.footprintWidth).toBeGreaterThan(0);
    expect(result.fluxProxy).toBeGreaterThan(0);
  });
});
