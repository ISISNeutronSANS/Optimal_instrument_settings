# Instrument Geometry

## Slit layout (SANS)
Source → S1 → S2 → S3 → Sample → S4 → Detector

---

## Definitions

Slits:
- S1, S2, S3: upstream collimation
- S4: detector-side collimation

Distances:

- d1s: S1 → sample
- d2s: S2 → sample
- d3s: S3 → sample
- LSD: sample → detector

---

## Parametrisation

We work in 1D (transverse direction):

- position: x
- angle: θ

Ray equation:

x(z) = x₀ + θ·z

---

## Divergence

Each slit defines a constraint:

θᵢ ≤ Sᵢ / dᵢs

Overall divergence:

θ_max = min_i (Sᵢ / dᵢs)

---

## Key Insight

- The **smallest angular constraint dominates**
- Typically **S3 defines divergence**