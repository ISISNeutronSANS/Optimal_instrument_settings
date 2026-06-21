# Implementation Notes - SANS Slit Calculator
Generated from documentation analysis. This is the single source of truth for implementation decisions.

---

## Key Equations Extracted

### Umbra & Penumbra (from 05_umbra_penumbra.md, 07_algorithms.md)

**Definitions:**
- RO = SO/2 (source radius from slit size)
- RS = SS/2 (sample radius)  
- dOs: source → sample distance
- LSD: sample → detector distance

**Penumbra radius at detector:**
```javascript
R_pen = LSD * (RO / dOs)
```

**Full beam radius at detector:**
```javascript
R_total = abs(RS - LSD * ((RO+RS) / dOs))
```

**Divergence for each slit:**
```javascript
θᵢ = (SO-Sᵢ)/(2*(dOs-dᵢs))
```

**Overall minimum divergence:**
```javascript
θ_min = min_i(θᵢ)
```

### Flux & Phase Space (from 03_flux_and_phase_space.md, 07_algorithms.md)

**Count rate scaling:**
```javascript
count ∝ PHI * RO² * RS² / dOs²
```

Where:
- PHI = moderator brightness [n/(s·cm²·sr)]
- SO = source slit size (diameter in cm or mm - need to verify units)
- SS = sample aperture diameter  
- dOs = source-sample distance
- LSD = sample-detector distance

**Phase-space efficiency:** `eff = Φ_actual / Φ_optimal`

### ZOOM Instrument Geometry (from 13_instrument_zoom.md, 04_slit_optimisation.md)

ZOOM_4m configuration:
```javascript
Source slit SO = S2
Slits used: SO → S3 → S4 → Sample SS → Detector
S1 is ignored for ZOOM_4m
```

ZOOM_8m / 9.6m configuration:
```javascript
Source slit SO = S1  
Distance from S1 to slits/detector follows full layout:
- S2 at ~0 m (relative, based on document)
- S3 at ~2.0 m downstream of S2 (~4.2 m from S1)
- S4 at ~1.42 m downstream of S3 (~3.42 m total)
- Sample SS at 0.72 m downstream of S4 (total: dOs ≈ 4.14 m)  
```

**Detector distances:** LSD selectable as 4m, 8m, or 9.6m from sample position

### Optimization Rules (from 04_slit_optimisation.md)
- Ideal convergence: θᵢ = constant for all slits before sample
- Slits should never be tighter than downstream constraints  
- Ideally θ_min corresponds to sample divergence
- Focus point at detector when x(LSD+dOs)=0

### App Design Requirements (from 06_app_design.md)

**Required outputs:**
1. **Beam geometry:** Rfocus, Rpen, Rtotal
2. **Flux:** relative count rate  
3. **Derived:** Phase space efficiency, Flux penalty

---

## Test Cases from TESTS.md

Tests needed for:
- Helper functions (clamp(), safeDivide(), almostEqual())
- Effective source determination (identifies limiting component)
- Slit acceptance analysis (beam acceptance at each slit)  
- Inactive/oversized slits detection
- Full ZOOM calculations and consistency checks
- Edge cases, envelope relationships

---

## Implementation Approach Decisions Made:

1. **No PHi input** - The original spreadsheet uses it but for browser-only static app with user-specified parameters, flux will be based on geometric acceptance (SO² × SS² / dOs²). A PHI constant can optionally be used if the instrument value is known (~10^7-10^8 n/(s·cm²·sr) typical values mentioned in spreadsheets but not provided here.

2. **Unit consistency** - All distances relative to source (z=0), slit sizes and apertures treated consistently as diameters unless converted for radius calculations where RO = SO/2, RS = SS/2.

3. **Relative flux computation** - Normalized against current settings gives meaningful ratios even without absolute calibration constants. Larger slits → larger flux. 

4. **Deterministic optimizer** - Uses constrained search over slit configurations rather than random search as specified in requirements. Order: S1→S2→S3→S4, always keep downstream constraints looser than upstream to avoid clipping warnings.

5. **Numerical stability:**
   ```javascript
   EPS = 1e-12
   almostEqual(a,b) = Math.abs(a-b) < max(EPS*max(|a|,|b|), tolerance)
   clamp(value,min,max) = min > value ? min : (value > max ? max : value)
   safeDivide(num,denom,tol=1e-6) = denom === 0 || Math.abs(denom) < tol ? NaN/Infinity handling... 
   ```

---

## Files to Create

### Core modules:
```javascript
js/geometry.js       # ray propagation, aperture projection  
js/optics.js         # umbra/penumbra calculations
js/flux.js           # phase-space flux scaling
js/optimizer.js      # slit optimization logic
js/presets.js        # ZOOM preset configurations
js/validation.js     # geometric validity checks

### Entry points:
index.html   # main application with SVG viz  
style.css    # styling  
app.js       # wiring UI to calculations  

### Tests (in tests/ folder):
tests/geometry.test.js      
tests/optics.test.js        
tests/flux.test.js          
tests/optimizer.test.js     
```

---

## Architecture Notes from TESTS.md documentation:

1. Calculation logic separated from UI for testability  
2. Fast execution without browser needed for unit testing  

The application structure supports both direct DOM manipulation and ES module imports as shown in architecture diagram, ensuring clear separation between computation layers (geometry → optics → flux) that can be independently tested while providing cohesive results to a unified user interface.
