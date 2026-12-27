/**
 * Shared dependency-free timings for native motion and the web prototype.
 * instant: 0; fast: 140 (press feedback); standard: 220 (tabs/panels);
 * emphasized: 360 (larger entrances). Existing native values stay unchanged.
 */
export const MOTION_DURATION = {
  instant: 0,
  fast: 140,
  standard: 220,
  emphasized: 360,
} as const;

// One outward wave, including the last pixels fading at the edge.
export const MATRIX_DURATION = MOTION_DURATION.emphasized + MOTION_DURATION.fast;
