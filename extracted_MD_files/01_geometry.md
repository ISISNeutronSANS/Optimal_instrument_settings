# Instrument Geometry

## Slit layout (SANS)
Source → S1 → S2 → S3 → S4 →  Sample aperture SS →  Detector

---

## Definitions

Slits:
- S1, S2, S3, S4: upstream collimation
- sample aperture size SS (User input)

Distances:

- d1s: S1 → sample
- d2s: S2 → sample
- d3s: S3 → sample
- d4s: S4 → sample
- ds=0: sample → sample
- LSD: sample → detector

---

## Parametrisation

We work in 1D (transverse direction):

- position: x
- divergence angle: θ
- distance from source: z
- distance from source to detector: zD = LSD+d1s

Ray equation:

x(z) = S1/2 - θ·z

---

## Divergence

The slits sizes of the slits S2, S3 and the sample aperture SS define effective divergences:

θᵢ = (S1/2-Sᵢ/2) / (d1s-dᵢs)

Overall divergence:

θ_min = min_i (θᵢ)

---

## Key Insight

- The source of all radiation is S1, the slits and the sample size restrict the angular divergence of the beam
- The **smallest angular constraint dominates**
- Ideally **S1 and sample aperture define divergence**, that means **θ_min = θS**. Produce warning if violated.
- For optimal resolution the **focus point is at the detector position**, that means **x(LSD+d1s)=0**. Produce warning if violated.
- The other slits S2 and S3 and S4 should have similiar divergence and act as background scrapers.