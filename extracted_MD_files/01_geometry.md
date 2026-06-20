

## Definitions

Slits:
- S1, S2, S3, S4: upstream collimation
- sample aperture size SS (User input)
- source slit size SO

Distances:

- d1s: S1 → sample
- d2s: S2 → sample
- d3s: S3 → sample
- d4s: S4 → sample
- dss=0: sample → sample
- LSD: sample → detector
- dOs: SO → sample

---

# Instrument Geometry

## Slit layout (SANS) for ZOOM_4m setting
- Source Slit SO = S2 
- SO → S3 → S4 →  Sample aperture SS →  Detector
- S1 ignored

## Slit layout (SANS) for ZOOM_8m or ZOOM_9.6m setting
- Source Slit SO = S1
SO → S2 → S3 → S4 →  Sample aperture SS →  Detector

---

## Parametrisation

We work in 1D (transverse direction):

- position: x
- divergence angle: θ
- distance from source: z
- distance from source to detector: zD = LSD+dOs

Ray equation:

x(z) = SO/2 - θ·z

---

## Divergence

The slits sizes of the slits and the sample aperture SS define effective divergences:

θᵢ = (SO/2-Sᵢ/2) / (dOs-dᵢs)

Overall divergence:

θ_min = min_i (θᵢ)

---

## Key Insight

- The source of all radiation is the source slit, the downstream slits and the sample size restrict the angular divergence of the beam
- Ideally **the source slit and sample aperture define divergence**, that means **θ_min = θ_SS**. Produce warning if violated.
- For optimal resolution the **focus point is at the detector position**, that means **x(LSD+dOs)=0**. Produce warning if violated.
- The other slits between source slit and sample slit should have similiar divergence and act as background scrapers.