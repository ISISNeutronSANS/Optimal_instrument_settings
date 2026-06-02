# Core Algorithms (Implementation Ready)

## Step 1 – Inputs

From spreadsheet:

- Moderator brightness (PHI)
- R1, R4 (apertures)
- L1, L2=LSD+d4s (distances)
- λ, Δλ
- ΔRdet

---

## Step 2 – Flux

Flux ∝ PHI * R1² * R4² / L1²

---

## Step 3 – Penumbra

Rpen = L2 * (R1 / L1)

---

## Step 4 – Beam size

R_total = R4 + Rpen

---

## Step 5 – Q values

Q = (2π/λ) * (R / L2)

Evaluate at:

- Rfocus
- Rpen

---

## Step 6 – Resolution

σ_Q/Q = sqrt(
  (R1/L1)²
+ (R4/L2)²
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

count ∝ PHI * R1² * R4² / L1²

(relative scaling)

---

## Optional (advanced)

- LOQ model → replace Gaussian σQ
- TOF integration → λ-dependent weighting