import numpy as np
from dataclasses import dataclass


# -----------------------------
# Constants
# -----------------------------
PI = np.pi


# -----------------------------
# Data structures
# -----------------------------
@dataclass
class SANSInputs:
    # Geometry
    R1_mm: float        # aperture A1 radius [mm]
    R2_mm: float        # aperture A2 radius [mm]
    L1_m: float         # distance A1 -> A2 [m]
    L2_m: float         # distance A2 -> sample [m]

    # Beam properties
    wavelength_A: float     # λ [Angstrom]
    delta_lambda_A: float   # Δλ [Angstrom]

    # Detector
    delta_Rdet_mm: float    # detector resolution [mm]

    # Source
    PHI: float = 1e6        # moderator brightness (arb units)


@dataclass
class SANSResults:
    flux: float
    R_pen_mm: float
    R_total_mm: float

    Q_focus: float
    Q_edge: float

    sigQ_over_Q_focus: float
    sigQ_over_Q_edge: float


# -----------------------------
# Core physics functions
# -----------------------------

def compute_flux(inputs: SANSInputs) -> float:
    """
    Flux ∝ PHI * R1² * R2² / L1²
    """
    return inputs.PHI * (inputs.R1_mm**2) * (inputs.R2_mm**2) / (inputs.L1_m**2)


def compute_penumbra(inputs: SANSInputs) -> float:
    """
    Rpen = L2 * (R1 / L1)
    """
    return inputs.L2_m * (inputs.R1_mm / inputs.L1_m)


def compute_beam_radius(inputs: SANSInputs, R_pen: float) -> float:
    """
    Total beam radius at sample
    """
    return inputs.R2_mm + R_pen


def compute_Q(R_mm: float, inputs: SANSInputs) -> float:
    """
    Q = (2π / λ) * (R / L2)
    Convert R from mm to m
    """
    R_m = R_mm / 1000.0
    return (2 * PI / inputs.wavelength_A) * (R_m / inputs.L2_m)


def compute_sigma_Q_over_Q(R_mm: float, inputs: SANSInputs) -> float:
    """
    Total resolution:
    (σQ/Q)² =
        (R1/L1)² +
        (R2/L2)² +
        (ΔRdet/L2)² +
        (Δλ/λ)²
    """

    term_geom_1 = (inputs.R1_mm / inputs.L1_m)
    term_geom_2 = (inputs.R2_mm / inputs.L2_m)
    term_det    = (inputs.delta_Rdet_mm / inputs.L2_m)
    term_lambda = (inputs.delta_lambda_A / inputs.wavelength_A)

    sigma_rel = np.sqrt(
        term_geom_1**2 +
        term_geom_2**2 +
        term_det**2 +
        term_lambda**2
    )

    return sigma_rel


# -----------------------------
# Main engine
# -----------------------------
def compute_sans(inputs: SANSInputs) -> SANSResults:

    # Flux
    flux = compute_flux(inputs)

    # Penumbra
    R_pen = compute_penumbra(inputs)

    # Beam radius
    R_total = compute_beam_radius(inputs, R_pen)

    # Q range
    Q_focus = compute_Q(inputs.R2_mm, inputs)
    Q_edge  = compute_Q(R_total, inputs)

    # Resolution
    sigQ_focus = compute_sigma_Q_over_Q(inputs.R2_mm, inputs)
    sigQ_edge  = compute_sigma_Q_over_Q(R_total, inputs)

    return SANSResults(
        flux=flux,
        R_pen_mm=R_pen,
        R_total_mm=R_total,
        Q_focus=Q_focus,
        Q_edge=Q_edge,
        sigQ_over_Q_focus=sigQ_focus,
        sigQ_over_Q_edge=sigQ_edge
    )


# -----------------------------
# Example usage
# -----------------------------
if __name__ == "__main__":

    inputs = SANSInputs(
        R1_mm=10.0,
        R2_mm=5.0,
        L1_m=8.0,
        L2_m=4.0,
        wavelength_A=6.0,
        delta_lambda_A=0.6,
        delta_Rdet_mm=5.0,
        PHI=1e6
    )

    results = compute_sans(inputs)

    print("\n--- SANS Calculation ---")
    print(f"Flux (relative): {results.flux:.3e}")
    print(f"Penumbra (mm): {results.R_pen_mm:.2f}")
    print(f"Beam radius (mm): {results.R_total_mm:.2f}")
    print(f"Q_focus (1/A): {results.Q_focus:.4f}")
    print(f"Q_edge  (1/A): {results.Q_edge:.4f}")
    print(f"σQ/Q (focus): {results.sigQ_over_Q_focus:.4f}")
    print(f"σQ/Q (edge):  {results.sigQ_over_Q_edge:.4f}")