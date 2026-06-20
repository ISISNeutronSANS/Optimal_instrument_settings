# Umbra and Penumbra (Engineering Form)

## Definitions

- Umbra: fully illuminated region
- Penumbra: region with partial illumination

---

## Geometry

Consider:

source aperture radius RO = SO/2 
sample aperture radius RS = SS/2 
Distances:

- dOs (source → sample)
- LSD (sample → detector)


---

## Penumbra radius at detector

From simple ray geometry:

R_pen = LSD × (RO / dOs)

---


## Detector footprint

### Full beam radius at detector:

R_total = abs(RS - LSD * ((RO+RS) / dOs))

---

## Umbra condition

x(z) = SO - θ_min·z

Optimally **x(LSD+dOs)=0** .

---

## Divergence

The slits sizes of the slits and the sample aperture define effective divergences:

θᵢ = (SO-Sᵢ) /2/ (dOs-dᵢs)

Overall divergence:

θ_min = min_i (θᵢ)


## Interpretation

Penumbra determines:

- angular spread
- effective beamsize on detector
