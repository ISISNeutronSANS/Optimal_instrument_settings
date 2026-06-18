# Flux, Phase Space, and Count Rate

## Fundamental Quantity

Flux at the sample:

Φ [n/s] is proportional to:

Φ ∝ (Moderator brightness) × (phase space acceptance)

---

## Moderator brightness

Defined as:

B [n / (s · cm² · sr)]

(“moderator counts / steradian / cm² / sec”)

---

## Phase space acceptance

For pinhole SANS:

Φ ∝ B × (source aperture area) × (sample aperture area) / d1s²

---

### Using radii (circular apertures)

Φ ∝ B × (π S1²) × (π SS²) / d1s²

---

source (first) aperture: S1
distance of source aperture to sample: d1s
sample aperture: SS
distance of sample aperture to detector: LSD


---

## Key insight

> Flux depends on both apertures AND collimation length.

---

## Expected count rate

From spreadsheet:

count rate ∝ B × (S1² SS²) / d1s²

---

## Important scaling

| Parameter | Effect |
|-----------|-------|
| S1 ↑ | flux ↑ |
| SS ↑ | flux ↑ |
| d1s ↑ | flux ↓ (quadratic) |

---

## Phase-space efficiency

Define:

eff = Φ_actual / Φ_optimal

---

## Important physical interpretation

- Slits define *accepted phase space*
- downstream clipping reduces usable Φ

---

## Spreadsheet quantities

| Quantity | Meaning |
|---------|--------|
| PHI | moderator brightness |
| count | expected flux (relative scale) |
| Rfocus | focal radius |