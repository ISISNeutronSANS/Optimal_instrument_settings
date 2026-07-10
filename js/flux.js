/** 
 * @module flux
/** 
 * @module flux
 * Implements phase-space scaling and count rate calculations for SANS.
 * Contains: calculateFluxProxy()
 */

/**
 * Calculates the Flux Proxy based on the minimum phase volume.
 * Phase Volume = (Slit Size + Source Size) / Distance_from_Source
 * 
 * @param {Array} divergences - List of aperture objects containing size and pos (distance from source)
 * @returns {number} The minimum phase volume across all enabled apertures.
 */
export function calculateFluxProxy(divergences) {
    if (!divergences || divergences.length === 0) return 0;

    const phaseVolumes = divergences
        .filter(d => d.size > 0 && d.pos > 0)
        .map(d => {
            // Based on the updated definition: (Slit Size + Source Size) / Distance
            // Note: If sourceSize is not passed in the divergence object, 
            // it must be handled via the config. 
            // Assuming 'd' here represents a divergence record that includes the context.
            return (d.size + (d.sourceSize)) / d.pos;
        })
        .filter(v => isFinite(v) && v > 0);

    if (phaseVolumes.length === 0) return 0;

    return Math.min(...phaseVolumes);

}
