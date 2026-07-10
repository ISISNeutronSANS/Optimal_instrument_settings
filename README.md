# Optimal_instrument_settings

You are tasked to create a lightweight, static SANS slit-settings calculator for straight-through beam geometries. 
Before acting, read and follow:

* `./AGENTS.md`
'/extracted_MD_files'

Keep the generated content in the working directory and subdirectories.
You are not allowed to leave the workspace directory and its subfolders.

## What it does

The app models a vertical source, of up to four upstream slits, the sample aperture and the detector. For the SANS instrument ZOOM it provides editable presets.
As output the app gives estimates for:

- detector penumbra and umbra
- effective angular width of the beam on the detector
- angular view on the source at the sample
- a simple phase-space flux proxy onto the sample

The theory behind calculation these quantities is given in the  files contained in the the folders '/extracted_MD_files'. 

The files give information on 
- pinhole camera geometry for small-angle neutron scattering (SANS)
- slit optimisation logic
- Flux scaling (phase space)
- Umbra and Penumbra evolution
- Q-range definition
- equations you actually need for implementation for the small angle neutron instrument ZOOM

## Canonical Structure

```text
<root>/    
    extracted_MD_files/
	TESTS.md
    00_overview.md
    01_geometry.md
    03_flux_and_phase_space.md
    04_slit_optimisation.md
    05_umbra_penumbra.md
    06_app_design.md
    07_algorithms.md        
    13_instrument_zoom.md      
```

## Running it

Open `index.html` from this repository directly in a browser (via `file://`).

The implementation is intentionally self-contained: plain HTML, CSS and JavaScript with no extra build step for the end user. A user can simply open it in a web browser.

### How the JavaScript is loaded

`index.html` loads `app.bundle.js` as a **classic** `<script>` (not `<script type="module">`). ES modules are blocked by the browser's CORS policy when a page is opened via the `file://` protocol (Chrome/Edge reject cross-origin module requests from a `null` origin), which is why the modular source in `js/` cannot be imported directly from a local file.

`app.bundle.js` is a concatenation of the ES modules in `js/` produced by a tiny dependency-free Node script. The modular `js/` files remain the source of truth and are what the Jest tests import.

If you edit any file under `js/`, regenerate the bundle (requires Node.js, no npm/webpack/vite):

```bash
npm run build:bundle
```

The committed `app.bundle.js` is always up to date, so end users never need to run this.

## Testing it

The directory should contains comprehensive unit tests for the SANS slit optimizer calculations and display logic as described in the instructions in `TESTS.md`.
The tests are run with:

```bash
npm test
```
