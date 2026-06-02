# Umbra and Penumbra (Engineering Form)

## Definitions

- Umbra: fully illuminated region
- Penumbra: region with partial illumination

---

## Geometry

Consider:

A1 radius = R1  
A2 radius = R2  
Distances:

- L1 (A1 → A2)
- L2 (A2 → sample)
- LSD (sample → detector)

---

## Penumbra size

From simple ray geometry:

R_pen = L2 × (R1 / L1)

---

From spreadsheet:

Penumbra explicitly calculated and tabulated [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Detector footprint

### Full beam radius:

R_total = R2 + R_pen

---

In spreadsheet:

Rpen + R2 → beam radius  
2×Rpen → penumbra width [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Umbra condition

Umbra exists only if:

R2 > R_pen

---

Otherwise:

→ fully penumbral beam

---

## Key result

For modern SANS:

- often R_pen > R2
→ no umbra

---

## Interpretation

Penumbra determines:

- angular spread
- effective resolution variation across detector

---

## Important note

Detector sees:

Q range from:

Rfocus → Rpen

---

## Spreadsheet columns

| Quantity | Meaning |
|----------|--------|
| Rpen | penumbra radius |
| Rpen+R2 | total beam size |
| 2×Rpen | edge spread |