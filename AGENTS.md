# Step-by-Step Instructions for a Coding Agent

## Goal

Build a **fully static, browser-based SANS slit-settings calculator** for straight-through beam geometries, using only:

* `index.html`
* `style.css`
* `app.js`
* optional supporting `.js` modules

No build step, no framework, no server.

Write, store and modify the generated code and logs in the working directory and subdirectories.
You are not allowed to leave the workspace directory and its subfolders.

The application must implement the theory and equations contained in:

```text
/extracted_MD_files/

00_overview.md
01_geometry.md
03_flux_and_phase_space.md
04_slit_optimisation.md
05_umbra_penumbra.md
06_app_design.md
07_algorithms.md
13_instrument_zoom.md

TESTS.md
```

Open `index.html` directly in a browser and everything must work.

***

# Phase 1 — Read and Understand the Documentation

Before writing any code:

1. Read every markdown file inside:

```text
/extracted_MD_files/
```

in the following order:

```text
00_overview.md
01_geometry.md
03_flux_and_phase_space.md
05_umbra_penumbra.md
04_slit_optimisation.md
07_algorithms.md
13_instrument_zoom.md
06_app_design.md
TESTS.md
```

2. Extract and document:

### Geometry parameters

Identify:

* source height
* slit heights
* slit positions
* sample aperture
* sample position
* detector distance
* detector plane

### Required outputs

Determine exact formulae for:

* detector umbra
* detector penumbra
* beam angular width at detector
* source angular view from sample
* flux proxy

### Instrument presets

Identify all ZOOM configuration values:

* source position
* slit positions
* nominal slit sizes
* detector distances
* default configurations

### Optimisation logic

Identify:

* constraints
* acceptance conditions
* ordering rules
* maximum opening rules
* clipping conditions

Create an implementation note document before coding.

***

# Phase 2 — Define Architecture

Implement the following structure:

```text
/
├── index.html
├── style.css
├── app.js

├── js/
│   ├── geometry.js
│   ├── optics.js
│   ├── flux.js
│   ├── optimizer.js
│   ├── presets.js
│   └── validation.js

├── tests/
│   ├── geometry.test.js
│   ├── optics.test.js
│   ├── flux.test.js
│   ├── optimizer.test.js
│   └── ui.test.js

└── extracted_MD_files/
```

Keep everything ES Modules.

No bundler.

***

# Phase 3 — Build Core Mathematical Engine

Create pure functions first.

All calculations must be independent from the UI.

***

## 3.1 Geometry Module

File:

```javascript
js/geometry.js
```

Functions:

```javascript
lineThroughPoints()
projectAperture()
beamEnvelope()
intersectionAtDistance()
heightAtDistance()
```

Responsibilities:

* ray propagation
* aperture projection
* beam trajectory calculations
* detector projection

All geometry functions must be deterministic.

No HTML interaction.

***

## 3.2 Umbra/Penumbra Module

File:

```javascript
js/optics.js
```

Implement equations exactly as defined in:

```text
05_umbra_penumbra.md
07_algorithms.md
```

Functions:

```javascript
calculateUmbra()
calculatePenumbra()
calculateDetectorBeamWidth()
```

Return:

```javascript
{
  umbra,
  penumbra,
  totalWidth
}
```

Requirements:

* support arbitrary number of slits
* support 0–4 upstream slits
* support source aperture
* support sample aperture

***

## 3.3 Angular Calculations

Add:

```javascript
calculateSourceView()
calculateAngularBeamWidth()
```



Use helper conversions.

Outputs:

```javascript
radians
degrees
milliradians
```

***

## 3.4 Flux Module

File:

```javascript
js/flux.js
```

Implement phase-space scaling exactly as described in

```text
03_flux_and_phase_space.md
```

Functions:

```javascript
calculateFluxProxy()
calculateRelativeFlux()
```

Requirements:

* dimensionless output
* normalization against current settings
* stable when slit sizes become small

***

# Phase 4 — Slit Optimizer

File:

```javascript
js/optimizer.js
```

Implement optimization logic from:

```text
04_slit_optimisation.md
07_algorithms.md
```

Functions:

```javascript
findOptimalSlits()
evaluateConfiguration()
```

Optimization targets:

1. maximize flux
2. preserve required beam quality
3. enforce geometric constraints
4. preserve umbra requirement

Input:

```javascript
{
  source,
  slits,
  sample,
  detector
}
```

Output:

```javascript
{
  slitSettings,
  flux,
  umbra,
  penumbra,
  score
}
```

Requirements:

* deterministic
* reproducible
* no random search

Use exhaustive or constrained search.

***

# Phase 5 — Instrument Presets

File:

```javascript
js/presets.js
```

Create:

```javascript
ZOOM_PRESETS
```

based entirely on:

```text
13_instrument_zoom.md
```

Include:

```javascript
ZOOM_4m
ZOOM_8m
ZOOM_9.6m

```

if documented.

Each preset must populate:

```javascript
source
slits
sample
detector
```

Provide:

```javascript
loadPreset(name)
```

***

# Phase 6 — Validation Layer

File:

```javascript
js/validation.js
```

Checks:

### Apertures

No negative values.

### Distances

Strictly increasing coordinates:

```text
source (z=0) 
z is distance relative to source:
slit1
slit2
slit3
slit4
sample
detector
```

### Physical validity

Reject:

* negative beam widths
* inverted geometry
* NaN
* Infinity

Function:

```javascript
validateConfiguration()
```

Return:

```javascript
{
  valid,
  errors
}
```

***

# Phase 7 — User Interface

Create a lightweight interface.

***

## Input Section

Parameters:

### Source

```text
Position
Height
```

### Slits

Up to four slits:

```text
Position
Height
```

Enable/disable each slit.

### Sample

```text
Position
Height
```

### Detector

```text
Distance
```

### Presets

Dropdown:

```text
ZOOM_4m
ZOOM_8m
ZOOM_9.6m
...
```

Buttons:

```text
Load
Optimize
Reset
```

***

## Results Panel

Display:

```text
Umbra
Penumbra
Detector Beam Width
Angular Width
Source View Angle
Flux Proxy
Relative Flux
```

Highlight invalid states.

***

## Visualization

Add SVG rendering.

Display:

```text
Source
Slits
Sample
Detector
```

Draw:

* beam edges
* umbra envelope
* penumbra envelope

Update live.

***

# Phase 8 — Application Wiring

File:

```javascript
app.js
```

Workflow:

```javascript
input change
   ->
validate
   ->
compute
   ->
render output
   ->
render SVG
```

Requirements:

* live updates
* no page reloads
* no global mutable state beyond current model

***

# Phase 9 — Unit Tests

Read and follow:

```text
TESTS.md
```

Create all tests specified there.

Minimum coverage:

***

## Geometry

Verify:

* projection calculations
* intersections
* detector projection

***

## Umbra/Penumbra

Known analytical examples:

```javascript
expectedUmbra
expectedPenumbra
```

within tolerance (set by user).

***

## Flux

Verify:

* scaling law
* normalization
* monotonicity

Examples:

```javascript
larger slit => larger flux
```

***

## Optimizer

Verify:

* optimizer never violates constraints
* optimizer increases flux when possible
* optimizer reproducible

***

## UI

Verify:

* preset loading
* result updates
* validation messages

***

# Phase 10 — Numerical Stability

Add utility helpers:

```javascript
EPS = 1e-12
```

Use:

```javascript
almostEqual()
clamp()
safeDivide()
```

Requirements:

* no NaN propagation
* no division-by-zero crashes
* stable very-small-aperture behavior

***

# Phase 11 — Acceptance Criteria

The task is complete only when:

### Functional

* All documented equations implemented.
* All documented ZOOM presets implemented.
* Optimizer operational.
* SVG beam visualization operational.

### Quality

* Pure computational core.
* No duplicated formulas.
* Tests pass.

### Deployment

User can:

```text
git clone
open index.html
```

and immediately use the calculator.

No:

* npm
* webpack
* vite
* react
* external dependencies

***

# Important Implementation Rule

Treat the markdown files as the **single source of truth**. Do not invent equations, constants, slit positions, optimization criteria, flux scaling laws, or ZOOM geometry values. Every calculation must be traceable to the documentation in `/extracted_MD_files`, and tests should use the worked examples and reference values provided there wherever available.
