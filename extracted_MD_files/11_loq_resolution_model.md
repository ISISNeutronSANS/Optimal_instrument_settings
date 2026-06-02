# LOQ Resolution Model (RESOL2)

## Origin

The FORTRAN code RESOL2 implements a parameterised model of LOQ resolution.

---

## Key structure

Resolution expressed as:

FWHM(Q) / Q = TSIG1BYQ

where:

FWHM = 2.35 * σ

---

## Model characteristics

From RESOL2:

- empirical fits to:
  - Mildner geometry
  - moderator time distribution
- averaged over λ = 2–10 Å

---

## Functional form

Piecewise polynomial:

TSIG1BYQ = f(Q, Q², 1/Q, ...)

---

## Example behaviour

Low Q:
- dominated by geometry

High Q:
- dominated by wavelength spread

---

## Advanced model (NSHAPE=5)

Resolution expressed as:

exp( -½ [A / (σ1 + σ2|A| + σ3 A)]² )

where:

A = (Q - Q₀)

---

## Interpretation

- σ1 → Gaussian core
- σ2, σ3 → asymmetry and long tails

---

## Key insight

> LOQ resolution is NOT Gaussian and must be treated carefully.

---

## Practical use in app

Option 1 (fast):
- use σ_Q approximation

Option 2 (accurate):
- implement RESOL2 fits vs Q

---

## Recommendation

Provide:

- "fast mode" (Gaussian)
- "LOQ model" (empirical)

---

## Warning

RESOL2:

- valid only in LOQ Q range
- poor extrapolation at extremes