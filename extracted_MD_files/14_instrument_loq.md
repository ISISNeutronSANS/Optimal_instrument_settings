# LOQ Instrument (Integrated Model)

## Geometry + Resolution

LOQ combines:

- pinhole geometry
- TOF wavelength spread
- empirical resolution function

---

## Spreadsheet confirms

Resolution computed via:

- Mildner-Carpenter geometry
- Δλ contribution
- detector resolution [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Flux calculation

Φ ∝ PHI * R1² * R2² / L1²

---

## Penumbra

Rpen = L2 * (R1 / L1)

---

## Q-range

Q_min ≈ (2π/λ_max) * (Rfocus / L2)  
Q_max ≈ (2π/λ_min) * (Rpen / L2)

---

## Resolution output format

From spreadsheet:

- Q at (Rfocus)
- σQ/Q
- Q at (Rpen)
- σQ/Q

---

## Key behaviour

- widening apertures:
  - increases flux
  - worsens Q resolution
- longer L1:
  - improves resolution
  - reduces flux

---

## Validation

RESOL2 reproduces:

- Q-dependent smearing
- asymmetric resolution

---

## Practical use

Use LOQ as:

- benchmark instrument
- resolution validation reference