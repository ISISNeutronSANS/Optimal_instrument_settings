# TOF SANS Resolution (Mantid + Seeger)

## Overview

At pulsed sources (ISIS), resolution has TWO components:

σ_Q² = σ_geom² + σ_TOF²

---

## Key point

> Resolution is NOT Gaussian and NOT symmetric in TOF SANS.

(Seeger 1986)

---

## Mantid formulation

In TOFSANSResolutionByPixel:

Resolution per pixel is computed as:

σ_Q² =
  (∂Q/∂θ)² σ_θ²
+ (∂Q/∂λ)² σ_λ²

---

## Contributions

### 1. Angular (geometry)

σ_θ² ≈
  (S1/L1)²
+ (S2/L1)²
+ (pixel/L2)²

→ from Mildner

---

### 2. Wavelength (TOF)

σ_λ arises from:

- moderator pulse width
- chopper system
- detector timing

Seeger shows:

- short λ → large Q smearing
- long λ → sharper resolution

---

## Important feature

> Resolution function is asymmetric with a long high-Q tail.

---

## Practical implementation

In your app:

σ_Q ≈ sqrt(
  (k σθ)²
+ (Q σλ/λ)²
)

---

## Advanced feature

Allow selection:

- constant λ (reactor-like)
- TOF weighted (ISIS mode)

---

## Insight

TOF instruments:

- measure full Q-range in one setting
- but resolution varies with λ strongly

→ must be included for realistic optimisation