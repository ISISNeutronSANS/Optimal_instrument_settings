# Q Resolution (Full Engineering Model)

## Definition

Q = (4π / λ) sin(θ/2) ≈ (2π/λ) θ

---

## Contributions to σQ

σ_Q² = σ_geom² + σ_λ² + σ_det²

---

## 1. Geometrical (Mildner & Carpenter)

σ_Q/Q ≈

sqrt(
  (R1/d1s)²
+ (RS/LSD)²
+ (ΔRdet / LSD)²
)

detector pixel size: ΔRdet
source (first) aperture size: R1=S1/2
distance of source aperture to sample: d1s
sample aperture size: RS=SS/2
distance of sample aperture to detector: LSD
---

From spreadsheet:

radial Q resolution uses Mildner & Carpenter equation [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## 2. Wavelength resolution

σ_Q/Q (λ) = Δλ / λ

---

## 3. Detector resolution

σ_Q/Q (det) = ΔRdet / R

where:
- ΔRdet = pixel or detector resolution (mm)
- R = scattering radius

---

## Combined resolution

σ_Q/Q ≈

sqrt(
  (R1/d1s)²
+ (RS/LSD)²
+ (ΔRdet/LSD)²
+ (Δλ/λ)²
)

---

## Spreadsheet quantities

| Symbol | Meaning |
|-------|--------|
| Lambda | λ (Å) |
| Delta Lam | Δλ (Å) |
| Delta Rdet | detector resolution (mm) |
| sigQ/Q | fractional resolution |

---

## Important insight

- low Q → geometry dominates  
- high Q → wavelength dominates (TOF)

---

## Typical usage

Evaluate:

Q at Rfocus  
Q at Rpen

→ corresponds to:

- best resolution (center)
- worst resolution (edge)

---

## Practical recommendation

Compute:

σQ/Q at multiple radii across detector

(as Mantid does pixel-wise)