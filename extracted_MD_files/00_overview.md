# SANS Instrument Slit Optimisation – Overview

This project aims to build a slit optimisation tool for a SANS instruments with pinhole camera geometry.

## Goal

Provide real-time optimisation of:

- slit settings (S1–S4)
- beam divergence
- flux
- beam footprint on detector (umbra and penumbra)

## Core Concept

SANS instruments:

- use **straight-through beams**
- measure **angular spread**
- are defined by **collimation geometry**


---

## Conceptual Summary

| Quantity | Controlled by |
|--------|---------------|
| Divergence | slit geometry |
| Flux | phase-space acceptance |
| Resolution | divergence  |
| Beam shape | umbra + penumbra |

---

## Design Principle

> The instrument maximises flux at fixed resolution by preserving phase space.