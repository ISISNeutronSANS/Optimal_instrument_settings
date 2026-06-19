# Optimal_instrument_settings

A lightweight, static SANS slit-settings calculator for straight-through beam geometries.

## What it does

The app models a vertical source, of up to four upstream slits, the sample aperture and the detector. For the ISIS SANS instruments LARMOR, and ZOOM it provides editable presets.
As output the app gives estimates for:

- detector penumbra and umbra
- effective angular width of the beam on the detector
- angular view on the source at the sample
- a simple phase-space flux proxy onto the sample

The theory behind calculation these quantities is given in files contained in the the folders '/extracted_MD_files'. 

The files give information on 
- geometry for SANS
- slit optimisation logic
- Flux scaling (phase space)
- Umbra and Penumbra evolution
- Q-range definition
- Resolution trade-offs
- webpage to calculate reflectometer setting as an example how it is done for another instrument group
- equations you actually need for implementation for the instruments LARMOR, ZOOM

## Canonical Structure

```text
<root>/
    extracted_MD_files/
    00_overview.md
    01_geometry.md
    02_resolution.md
    03_flux_and_phase_space.md
    04_slit_optimisation.md
    05_umbra_penumbra.md
    06_app_design.md
    07_algorithms.md       
    12_instrument_larmor.md       
    13_instrument_zoom.md         
    15_python_calculation_engine.py 
    Neutron Reflectometry Angulator.html
```

## Running it

Open `index.html` from this repository in a browser.

The implementation is intentionally self-contained: plain HTML, CSS and JavaScript with no extra build step.
