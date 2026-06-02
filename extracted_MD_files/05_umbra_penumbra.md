# Umbra and Penumbra (Engineering Form)

## Definitions

- Umbra: fully illuminated region
- Penumbra: region with partial illumination

---

## Geometry

Consider:

A1 source aperture radius = R1  
A2 sample aperture radius = R4  
Distances:

- d1s-d4s (A1 → A2)
- d4s (A2 → sample)
- LSD (sample → detector)
- L2=LSD+d4s

---

## Penumbra size

From simple ray geometry:

R_pen = L2 × (R1 / d1s)

---

From spreadsheet:

Penumbra explicitly calculated and tabulated [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Detector footprint

### Full beam radius:

R_total = R4 + R_pen

---

In spreadsheet:

R_pen + R4 → beam radius  
2×Rpen → penumbra width [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Umbra condition

Umbra exists only if:

R4 > R_pen

---

Otherwise:

→ fully penumbral beam

---

## Key result

For modern SANS:

- often R_pen > R4
→ no umbra

---

## Interpretation

Penumbra determines:

- angular spread
- effective resolution variation across detector

---

## Spreadsheet columns

| Quantity | Meaning |
|----------|--------|
| Rpen | penumbra radius |
| Rpen+R4 | total beam size |
| 2×Rpen | edge spread |