# LARMOR Instrument Geometry

## Source → Sample

From McStas model:

- Moderator → guides → coarse jaws → slits → sample

---

## Key components

### Coarse jaws (S1)

Located at:

≈ 17.05 m from source [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/Larmor_with_sample_2m.txt)

---

### Collimation slit (S2)

Located at:

≈ 20.43 m [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/Larmor_with_sample_2m.txt)

---

### Sample slit (S3)

Located at:

≈ 25.25 m [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/Larmor_with_sample_2m.txt)

---

### Sample position

≈ 25.3 m [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/Larmor_with_sample_2m.txt)

---

## Distances (important for app)

d1s ≈ 8.3 m

d2s ≈ 4.9 m

d3s ≈ 0.05 m

---

## Detector

Distance:

configurable (~2–10 m)

---

## Key features

- long collimation (high resolution)
- narrow divergence
- flexible detector distance

---

## Practical consequence

- usually S3 defines divergence
- upstream slits must avoid clipping

---

## App implementation

Preset:

{
  instrument: "LARMOR",
  z2: 4–5 m,
  z3: ~8 m total,
  default S3 ≈ few mm
}