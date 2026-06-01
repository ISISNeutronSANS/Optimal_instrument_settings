# Optimal_instrument_settings

A lightweight, static SANS slit-settings calculator for straight-through beam geometries.

## What it does

The app models a vertical source, three upstream slits, the sample plane, an on-axis slit 4 after the sample, and the detector. For the ISIS SANS instruments LARMOR, SANS2D, and ZOOM it provides editable presets and estimates:

- sample penumbra and umbra
- detector penumbra and umbra
- effective angular width of the beam on the detector
- angular view on the source at the sample
- a simple phase-space flux proxy onto the sample

## Running it

Open `/tmp/workspace/dehoni/Optimal_instrument_settings/index.html` in a browser.

The implementation is intentionally self-contained: plain HTML, CSS and JavaScript with no extra build step.
