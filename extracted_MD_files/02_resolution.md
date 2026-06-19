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


