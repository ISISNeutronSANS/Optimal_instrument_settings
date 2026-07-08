# Core Algorithms (Implementation Ready)

## Step 1 – Inputs

From spreadsheet:

- Moderator brightness (PHI)
- R1, RS (apertures radii)
- L1, L2=LSD (distances)
- λ, Δλ
- ΔRdet

---

## Step 2 – Flux

Flux ∝ PHI * R1² * RS² / L1²

---

## Step 3 – Penumbra at detector

Rpen = L2 * (R1 / L1)

---

## Step 4 – Beam size at detector

R_total = abs(RS - L2 * ((R1+RS) / L1))

---

## Step 5 – Q values

Q = (2π/λ) * (R_total / L2)

---

## Step 6 – Resolution

σ_Q/Q = sqrt(
  (R1/L1)²
+ (RS/L2)²
+ (ΔRdet/L2)²
+ (Δλ/λ)²
)

---

## Step 7 – Output values

From spreadsheet:

| Output | Meaning |
|--------|--------|
| Rfocus | central beam |
| Rpen | edge |
| Q at Rfocus | low Q limit |
| σQ/Q | resolution at center |
| Q at Rpen | high Q |
| σQ/Q | resolution at edge |

---

## Step 8 – Count rate

count ∝ PHI * R1² * RS² / L1²

(relative scaling)

---
