# Core Algorithms (Implementation Ready)

## Step 1 – Inputs

From spreadsheet:

- Moderator brightness (PHI)
- RO=SO/2 (source apertures radius)
- RS=RS/2 (sample apertures radii)
- dOs (source → sample)
- LSD (sample → detector)
- ΔRdet

---

## Step 2 – Flux

Flux ∝ PHI * RO² * RS² / dOs²

---

## Step 3 – Penumbra at detector

Rpen = LSD * (RO / dOs)

---

## Step 4 – Beam size at detector

R_total = abs(RS - LSD * ((RO+RS) / dOs))


---

## Step 5 – Output values


| Output | Meaning |
|--------|--------|
| Rfocus | central beam |
| Rpen | edge |


---

## Step 8 – Count rate

count ∝ PHI * RO² * RS² / dOs²

(relative scaling)

---
