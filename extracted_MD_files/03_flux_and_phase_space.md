# Flux, Phase Space, and Count Rate

## Fundamental Quantity

Flux at the sample:

Φ [n/s] is proportional to:

Φ ∝ (Moderator brightness) × (phase space acceptance)

---

## Moderator brightness

Defined as:

B [n / (s · cm² · sr)]

(“moderator counts / steradian / cm² / sec” in your spreadsheet)

---

## Phase space acceptance

For pinhole SANS:

Φ ∝ B × (A1 area) × (A2 area) / L1²

---

### Using radii (circular apertures)

Φ ∝ B × (π R1²) × (π R2²) / L1²

---

### Practical simplified relation

From spreadsheet:

Φ ∝ PHI × A1 × A2 / L1² [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Key insight

> Flux depends on both apertures AND collimation length.

---

## Expected count rate

From spreadsheet:

count rate ∝ B × (R1² R2²) / L1²

---

## Important scaling

| Parameter | Effect |
|-----------|-------|
| R1 ↑ | flux ↑ |
| R2 ↑ | flux ↑ |
| L1 ↑ | flux ↓ (quadratic) |

---

## Phase-space efficiency

Define:

eff = Φ_actual / Φ_optimal

Example (equal slits):

eff = 1 - z₂/(2z₃)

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