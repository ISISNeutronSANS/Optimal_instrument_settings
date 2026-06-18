# Umbra and Penumbra (Engineering Form)

## Definitions

- Umbra: fully illuminated region
- Penumbra: region with partial illumination

---

## Geometry

Consider:

source aperture radius R1 = S1/2 
sample aperture radius R4 = S4/2 
Distances:

- d1s-d4s (A1 → sample)
- LSD (sample → detector)
- L2=LSD

---

## Penumbra radius at detector

From simple ray geometry:

R_pen = L2 × (R1 / d1s)

---

From spreadsheet:

Penumbra explicitly calculated and tabulated [1](https://stfc365-my.sharepoint.com/personal/dirk_honecker_stfc_ac_uk/_layouts/15/Doc.aspx?sourcedoc=%7B1B5BE5B7-2EC7-4BA9-B136-FFD2954E9C50%7D&file=Qranges_distances_TS2_ESS_03feb16_choppers.xls&action=default&mobileredirect=true)

---

## Detector footprint

### Full beam radius at detector:

R_total = abs(R4 - L2 * ((R1+R4) / L1))

---

## Umbra condition

x(z) = S1 - θ_min·z

Optimally **x(LSD+d1s)=0** .

---

## Divergence

The slits sizes of the slits S2, S3 and the sample aperture S4 define effective divergences:

θᵢ = (S1-Sᵢ) /2/ (d1s-dᵢs)

Overall divergence:

θ_min = min_i (θᵢ)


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