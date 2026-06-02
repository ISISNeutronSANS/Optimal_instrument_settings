# SANS Instrument Slit Optimisation – Overview

This project aims to build a reflectometry-style optimisation tool (similar to
https://refcalc.appspot.com/slits) for SANS instruments at ISIS (LARMOR, SANS2D, ZOOM).

## Goal

Provide real-time optimisation of:

- slit settings (S1–S4)
- beam divergence
- flux
- Q-resolution
- beam footprint (umbra and penumbra)

## Core Concept

SANS instruments:

- use **straight-through beams**
- measure **angular spread → Q resolution**
- are defined by **collimation geometry**

Unlike reflectometry:
- there is no single scattering angle
- resolution depends on **beam divergence and wavelength spread**

---

## Key References

- Mildner & Carpenter (1984): Geometric resolution and optimisation
- Seeger (1986): Resolution and phase-space behaviour at pulsed sources

---

## Conceptual Summary

| Quantity | Controlled by |
|--------|---------------|
| Divergence | slit geometry |
| Flux | phase-space acceptance |
| Resolution | divergence + wavelength spread |
| Beam shape | umbra + penumbra |

---

## Design Principle

> The instrument maximises flux at fixed resolution by preserving phase space.