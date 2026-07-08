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

Φ ∝ B × (source aperture area) × (sample aperture area) / dOs²

---

### Using radii (circular apertures)

Φ ∝ B × (π SO²) × (π SS²) / dOs²

---

source (first) aperture: SO
distance of source aperture to sample: dOs
sample aperture: SS
distance of sample aperture to detector: LSD


---

## Key insight

> Flux depends on both apertures AND collimation length.

---

## Expected count rate

From spreadsheet:

count rate ∝ B × (SO² SS²) / dOs²

---

## Important scaling

| Parameter | Effect |
|-----------|-------|
| SO ↑ | flux ↑ |
| SS ↑ | flux ↑ |
| dOs ↑ | flux ↓ (quadratic) |

---

## Phase-space efficiency

Define:

eff = Φ_actual / Φ_optimal

---

## Important physical interpretation

- Slits define *accepted phase space*
- downstream clipping reduces usable Φ

