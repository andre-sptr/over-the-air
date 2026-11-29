export const TX_POSITION: [number, number, number] = [-9.0, 0.25, 0];
export const RX_POSITION: [number, number, number] = [9.5, 0.25, 0];
export const REPEATER_FEED_OFFSET: [number, number, number] = [0.3, 3.55, 0];

export function getBaseRidgeHeight(x: number, z: number): number {
  const summitRidge =
    2.7 * Math.exp(-(x * x) / 10.5) * (0.88 + 0.12 * Math.cos(z * 0.35));
  const spurBase =
    3.55 *
    Math.exp(-((x + 4.35) * (x + 4.35)) / 3.6) *
    (0.86 + 0.14 * Math.cos(z * 0.45));
  const valleyRipple = 0.16 * Math.sin(x * 0.42) * Math.cos(z * 0.44);
  return summitRidge + spurBase + valleyRipple - 0.35;
}

export function getSpurMask(x: number, z: number): number {
  return (
    Math.exp(-((x + 4.35) * (x + 4.35)) / 3.6) * (0.86 + 0.14 * Math.cos(z * 0.45))
  );
}

/**
 * Maps Chapter 04 ridge obstruction offset (-60..100 m) to GPU terrain lift.
 * Calibrated so 0 m places the spur crest tangent to the 10 km uplink ray.
 */
export function getDynamicRidgeDelta(ridgeOffsetMeters: number): number {
  return 0.76 + ridgeOffsetMeters * 0.02;
}
