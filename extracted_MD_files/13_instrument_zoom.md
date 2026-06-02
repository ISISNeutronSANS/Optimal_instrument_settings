# ZOOM Instrument Geometry

## Overview

ZOOM is a flexible SANS instrument with:

- supermirror bender
- variable collimation
- multiple slits (S1–S5)

---

## Beam transport

- Moderator → bender → guides → slits → sample → detector

---

## Important components

### Bender

- length ~3.25 m
- removes fast neutrons
- introduces angular structure [2](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/zoom_sample_4m_measured_distances.txt)

---

### Slits

#### S1

≈ 0.47 m after guide system

#### S2

distance:
~4.2 m from S1 [2](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/zoom_sample_4m_measured_distances.txt)

---

#### S3

distance:
~2.0 m downstream of S2 [2](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/zoom_sample_4m_measured_distances.txt)

---

#### S4 (post-sample)

located after S3, controls detection acceptance

---

## Sample

small (~8 mm aperture)

---

## Detector

distance:

~4 m typical [2](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/Documents/Microsoft%20Copilot%20Chat%20Files/zoom_sample_4m_measured_distances.txt)

---

## Important physics

- short collimation → high flux
- bender modifies divergence distribution
- S4 crucial for resolution

---

## Implications for your app

Unlike simple SANS:

- divergence is NOT purely geometric
- must combine:
  - slit geometry
  - guide divergence
  - bender effects

---

## Simplified model

For optimisation tool:

- treat bender as effective source
- start at S1

---

## Recommendation

Provide two modes:

1. simplified (slits only)
2. advanced (include guide divergence)