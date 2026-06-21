# 📑 Implementation Note: SANS Slit Calculator Design
**Source Documentation:** 00_overview.md, 01_geometry.md, 03_flux_and_phase_space.md, 05_umbra_penumbra.md, 04_slit_optimisation.md, 07_algorithms.md, 13_instrument_zoom.md, 06_app_design.md, TESTS.md.

***
## I. Geometry Parameters & Definitions
The system operates in a straight-through beam geometry (1D transverse plane). All coordinates are relative to the source ($z=0$).

*   **Source Aperture:** Source slit size $SO$. Radius: $R_{O} = SO/2$. Location: $z_O = 0$.
*   **Slits:** Up to four upstream slits ($S1, S2, S3, S4$) with defined sizes and positions.
    *   The layout depends on the ZOOM preset (e.g., `ZOOM_4m` uses $SO \to S3 \to S4$, while `ZOOM_8m`/`ZOOM_9.6m` use $SO \to S2 \to S3 \to S4$).
*   **Sample Aperture:** Size $SS$. Radius: $R_{S} = SS/2$. Position: $z_{sample}$.
*   **Detector:** Defined by a distance ($LSD$) and an aperture size ($\Delta R_{det}$ on the detector plane).

### II. Key Formulae & Required Outputs
| Quantity | Abbreviation / Output Name | Formula Source | Notes |
| :--- | :--- | :--- | :--- |
| **Umbra Radius** (at Sample) | $R_{\text{umbra}}$ | $\sim$ Simple geometry relations based on source/slits. | Defined by the minimum divergence among upstream slits and sample aperture interaction with $SO$. Must maintain convergence/opening cone. |
| **Penumbra Radius** (at Detector) | $R_{\text{pen}}$ | $R_{p} = LSD \cdot (R_O / d_{Os})$ | Calculated primarily from Source Aperture ($R_O$) and total source-to-detector distance ($d_{Os}$). |
| **Total Beam Width** (at Detector) | $R_{\text{total}}$ | $|R_S - LSD \cdot ((R_O + R_S)/d_{Os})|$ | Combines sample aperture size, source/slit contributions, and geometry. |
| **Angular Divergence ($\theta$)** | $\theta_i$ | $\frac{(SO-S_i)/2}{d_{os}-d_{is}}$ (for slit $i$) or derived from general ray propagation equation. | Overall minimum divergence: $\theta_{\min} = \min(\text{all } \theta_i)$. |
| **Source Angular View** | Source Angle | Based on aperture/slit geometry relative to distances. | Calculated using basic trigonometry based on geometry parameters. |
| **Flux Proxy (Count Rate)** | $\Phi$ | $\propto B \cdot \frac{R_O^2 R_S^2}{d_{Os}^2}$ (Core: 03\_flux) | $B$: Moderator Brightness ($\text{n}/\text{s} \cdot \text{cm}^{-2} \cdot \text{sr}^{-1}$). $\Phi$ is proportional to the phase space acceptance volume. |
| **Relative Flux** | $\Phi_{\text{rel}}$ | Ratio of actual calculated flux to an optimal reference state (e.g., maximizing slit size). | Measures efficiency loss due to non-optimal slits/apertures. |

### III. Optimization Logic & Constraints
*   **Goal:** Maximize Flux ($\Phi$) while maintaining beam quality and satisfying geometric constraints.
*   **Primary Constraint (Convergence):** Slits ($S_i$) must satisfy $\theta_i = \text{constant}$ or, more practically, should not be tighter than the downstream constraints to avoid artificial loss of usable phase space.
*   **Acceptance Criteria:** The calculated beam footprint must fall within acceptable ranges defined by system specifications and physical reality (e.g., $R_{\text{total}}$ non-negative).

### IV. Instrument Presets (ZOOM)
Presets define specific, fixed geometric values:
| Preset Name | Source Configuration | Slit Mapping | Detector Distance ($LSD$) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `ZOOM_4m` | $SO \to S3 \to S4$ | $S1$ ignored. Uses $S2$ as $SO$. | Selectable (4m, 8m, 9.6m) | Specific distances defined in 13\_instrument\_zoom.md. |
| `ZOOM_8m` | $SO \to S2 \to S3 \to S4$ | Uses all four slits sequentially as source/collimation element. | Selectable (4m, 8m, 9.6m) | Requires specific geometric mapping of all slits. |
| `ZOOM_9.6m` | $SO \to S2 \to S3 \to S4$ | Similar to ZOOM\_8m. | Selectable (4m, 8m, 9.6m) | Specific distances defined in 13\_instrument\_zoom.md. |

### V. Computational Implementation Details
*   **Numerical Stability:** Must implement `EPS = 1e-12`, `almostEqual()`, `clamp()`, and `safeDivide()` to prevent NaN/Infinity propagation, especially near zero apertures or collinear setups.
*   **Architecture:** Pure computational core functions in separate modules (`geometry.js`, `optics.js`, `flux.js`, etc.). No UI interaction allowed in these core files.