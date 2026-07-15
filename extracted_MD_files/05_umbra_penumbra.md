# Umbra and Penumbra (Engineering Form)

## Definitions

- Umbra: fully illuminated region
- Penumbra: region with partial illumination

---

## Geometry

Consider:

source aperture radius RO = SO/2 
sample aperture radius RS = SS/2 
Distances:

- dOs (source → sample)
- LSD (sample → detector)


---

## Penumbra radius at detector

From simple ray geometry:

R_pen = LSD × (RO / dOs)

---


## Detector footprint

### Full beam radius at detector:

R_total = abs(RS - LSD * ((RO+RS) / dOs))

---

## Umbra condition

x(z) = SO - θ_min·z

Optimally **x(LSD+dOs)=0** .

---

## Divergence

The slits sizes of the slits and the sample aperture define effective divergences:

θᵢ = (SO-Sᵢ) /2/ (dOs-dᵢs)

Overall divergence:

θ_min = min_i (θᵢ)


## Interpretation

Penumbra determines:

- angular spread
- effective beamsize on detector


# Area of Trapezoid to calculate RMS beam size

\[
A = \frac{1}{2}(a+b)h
\]

## Cases

### 1st Case
- \(a = 2\)
- \(b = 7.7\)

### 2nd Case
- \(a = 0\)
- \(b = 9.69\)

---

## One Half

### Area Integrals

\[
\int_{0}^{a/2} 1\,dx = \frac{a}{2}
\]

\[
\int_{a/2}^{b/2}
\left(
1-\frac{2(x-a/2)}{b-a}
\right)dx
=
\frac{b-a}{4}
\]

---

## RMS

\[
\sqrt{\langle x^2 \rangle}
\]

\[
\frac{a^2}{12}
\]

\[
\frac{4}{96}
\cdot
\frac{(a-b)(3a^2+2ab+b^2)}{(b-a)}
\]

---

## Second-Moment Integrals

\[
\int_{0}^{a/2} x^2\,dx
=
\frac{a^3}{24}
\]

\[
\int_{a/2}^{b/2}
\left(
x^2
-
\frac{2x^2(x-a/2)}{b-a}
\right)dx
=
-\frac{1}{96}(a-b)(3a^2+2ab+b^2)
\]

---

## Needs to Calculate

### Contribution from First Case

\[
\frac{1}{3} + 4.25
\]

### Contribution from Second Case

\[
3.91
\]
