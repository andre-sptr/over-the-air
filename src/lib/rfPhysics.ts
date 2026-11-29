export const SPEED_OF_LIGHT_M_S = 299_792_458;

export type BandId = 'vhf' | 'uhf' | 'shf';
export type TxPowerWatts = 0.5 | 5;
export type ClearanceStatus = 'clear' | 'marginal' | 'obstructed';

export const SQUELCH_THRESHOLD_DBM = -120;
export const HANDHELD_GAIN_DBI = 2.15;
export const REPEATER_GAIN_DBI = 6.0;
export const FEEDLINE_LOSS_DB = 1.5;
export const DUPLEXER_LOSS_DB = 2.0;
export const DEFAULT_MOUNTAIN_OBSTRUCTION_METERS = 450;
export const VALLEY_MOUNTAIN_BLOCKAGE_DB = 68;

export const DEFAULT_LINK_PARAMS = {
  distanceKm: 10,
  ridgeOffsetMeters: -45,
  txPowerWatts: 5 as TxPowerWatts,
} as const;

export interface RfBandConfig {
  id: BandId;
  label: string;
  shortLabel: string;
  frequencyMHz: number;
  repeaterOffsetMHz: number;
  duplexLabel: string;
  modulationDevKhz: number;
  useCase: string;
  carrierCycles: number;
  fresnelScale: number;
  whipScale: number;
}

export const BAND_LIST: readonly RfBandConfig[] = [
  {
    id: 'vhf',
    label: 'VHF 146.52 MHz',
    shortLabel: '146 MHz',
    frequencyMHz: 146.52,
    repeaterOffsetMHz: -0.6,
    duplexLabel: '-600 kHz',
    modulationDevKhz: 5,
    useCase: 'Open terrain handheld and mobile radio',
    carrierCycles: 12,
    fresnelScale: 1.35,
    whipScale: 1.35,
  },
  {
    id: 'uhf',
    label: 'UHF 433.92 MHz',
    shortLabel: '433 MHz',
    frequencyMHz: 433.92,
    repeaterOffsetMHz: 5.0,
    duplexLabel: '+5.0 MHz',
    modulationDevKhz: 5,
    useCase: 'Urban repeater and trunked radio',
    carrierCycles: 20,
    fresnelScale: 0.92,
    whipScale: 0.92,
  },
  {
    id: 'shf',
    label: 'ISM 2.437 GHz',
    shortLabel: '2.4 GHz',
    frequencyMHz: 2437,
    repeaterOffsetMHz: 40.0,
    duplexLabel: '+40.0 MHz',
    modulationDevKhz: 25,
    useCase: 'Directional short-range microwave span',
    carrierCycles: 32,
    fresnelScale: 0.48,
    whipScale: 0.56,
  },
] as const;

export const BANDS_BY_ID: Record<BandId, RfBandConfig> = {
  vhf: BAND_LIST[0],
  uhf: BAND_LIST[1],
  shf: BAND_LIST[2],
};

export interface LinkBudgetInput {
  frequencyMHz: number;
  distanceKm: number;
  ridgeOffsetMeters: number;
  txPowerWatts: number;
}

export interface SMeterReading {
  sUnits: number;
  overS9Db: number;
  label: string;
}

export interface LinkBudgetResult {
  wavelengthMeters: number;
  quarterWaveMeters: number;
  fresnelMidMeters: number;
  clearanceMeters: number;
  clearanceRatio: number;
  clearanceStatus: ClearanceStatus;
  fresnelV: number;
  diffractionLossDb: number;
  fsplDb: number;
  totalPathLossDb: number;
  txPowerDbm: number;
  rxPowerDbm: number;
  fadeMarginDb: number;
  squelchOpen: boolean;
  sMeter: SMeterReading;
}

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number.`);
  }
}

function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be a finite number.`);
  }
}

export function calculateWavelengthMeters(frequencyMHz: number): number {
  assertPositiveFinite(frequencyMHz, 'frequencyMHz');
  return SPEED_OF_LIGHT_M_S / (frequencyMHz * 1_000_000);
}

export function calculateQuarterWaveMeters(frequencyMHz: number): number {
  return calculateWavelengthMeters(frequencyMHz) / 4;
}

export function calculateFreeSpacePathLossDb(
  distanceKm: number,
  frequencyMHz: number,
): number {
  assertPositiveFinite(distanceKm, 'distanceKm');
  assertPositiveFinite(frequencyMHz, 'frequencyMHz');
  return 32.44 + 20 * Math.log10(distanceKm) + 20 * Math.log10(frequencyMHz);
}

export function calculateFirstFresnelRadiusMeters(
  d1Km: number,
  d2Km: number,
  frequencyMHz: number,
): number {
  assertPositiveFinite(d1Km, 'd1Km');
  assertPositiveFinite(d2Km, 'd2Km');
  assertPositiveFinite(frequencyMHz, 'frequencyMHz');
  const frequencyGHz = frequencyMHz / 1000;
  return 17.32 * Math.sqrt((d1Km * d2Km) / (frequencyGHz * (d1Km + d2Km)));
}

/**
 * Computes the ITU-R P.526 Fresnel-Kirchhoff diffraction parameter v.
 * Negative obstructionMeters indicate ridge clearance below direct LOS.
 */
export function calculateFresnelKirchhoffV(
  obstructionMeters: number,
  d1Km: number,
  d2Km: number,
  frequencyMHz: number,
): number {
  assertFinite(obstructionMeters, 'obstructionMeters');
  assertPositiveFinite(d1Km, 'd1Km');
  assertPositiveFinite(d2Km, 'd2Km');
  const wavelengthM = calculateWavelengthMeters(frequencyMHz);
  const d1M = d1Km * 1000;
  const d2M = d2Km * 1000;
  return obstructionMeters * Math.sqrt((2 * (d1M + d2M)) / (wavelengthM * d1M * d2M));
}

/**
 * Computes ITU-R P.526 single knife-edge diffraction attenuation in dB.
 */
export function calculateKnifeEdgeDiffractionLossDb(v: number): number {
  assertFinite(v, 'v');
  if (v <= -0.78) {
    return 0;
  }
  const term = Math.sqrt((v - 0.1) ** 2 + 1) + v - 0.1;
  return Math.max(0, 6.9 + 20 * Math.log10(term));
}

export function wattsToDbm(watts: number): number {
  assertPositiveFinite(watts, 'watts');
  return 10 * Math.log10(watts * 1000);
}

/**
 * Maps VHF/UHF received power in dBm to IARU Region 1 S-meter units (S9 = -93 dBm).
 */
export function formatSMeter(rxPowerDbm: number): SMeterReading {
  assertFinite(rxPowerDbm, 'rxPowerDbm');
  if (rxPowerDbm >= -93) {
    const overS9Db = Math.round(rxPowerDbm - -93);
    return {
      sUnits: 9,
      overS9Db,
      label: overS9Db > 0 ? `S9+${overS9Db}` : 'S9',
    };
  }
  const raw = Math.floor((rxPowerDbm - -147) / 6);
  const sUnits = Math.max(0, Math.min(8, raw));
  return {
    sUnits,
    overS9Db: 0,
    label: `S${sUnits}`,
  };
}

export function calculateLinkBudget(input: LinkBudgetInput): LinkBudgetResult {
  const { frequencyMHz, distanceKm, ridgeOffsetMeters, txPowerWatts } = input;
  assertPositiveFinite(distanceKm, 'distanceKm');
  assertFinite(ridgeOffsetMeters, 'ridgeOffsetMeters');

  const halfKm = distanceKm / 2;
  const wavelengthMeters = calculateWavelengthMeters(frequencyMHz);
  const quarterWaveMeters = wavelengthMeters / 4;
  const fresnelMidMeters = calculateFirstFresnelRadiusMeters(
    halfKm,
    halfKm,
    frequencyMHz,
  );
  const clearanceMeters = -ridgeOffsetMeters;
  const clearanceRatio = clearanceMeters / fresnelMidMeters;

  let clearanceStatus: ClearanceStatus;
  if (clearanceRatio >= 0.6) {
    clearanceStatus = 'clear';
  } else if (clearanceRatio >= 0) {
    clearanceStatus = 'marginal';
  } else {
    clearanceStatus = 'obstructed';
  }

  const fresnelV = calculateFresnelKirchhoffV(
    ridgeOffsetMeters,
    halfKm,
    halfKm,
    frequencyMHz,
  );
  const diffractionLossDb = calculateKnifeEdgeDiffractionLossDb(fresnelV);
  const fsplDb = calculateFreeSpacePathLossDb(distanceKm, frequencyMHz);
  const totalPathLossDb = fsplDb + diffractionLossDb;
  const txPowerDbm = wattsToDbm(txPowerWatts);
  const rxPowerDbm =
    txPowerDbm +
    HANDHELD_GAIN_DBI +
    REPEATER_GAIN_DBI -
    FEEDLINE_LOSS_DB -
    DUPLEXER_LOSS_DB -
    totalPathLossDb;
  const fadeMarginDb = rxPowerDbm - SQUELCH_THRESHOLD_DBM;
  const squelchOpen = fadeMarginDb >= 0;
  const sMeter = formatSMeter(rxPowerDbm);

  return {
    wavelengthMeters,
    quarterWaveMeters,
    fresnelMidMeters,
    clearanceMeters,
    clearanceRatio,
    clearanceStatus,
    fresnelV,
    diffractionLossDb,
    fsplDb,
    totalPathLossDb,
    txPowerDbm,
    rxPowerDbm,
    fadeMarginDb,
    squelchOpen,
    sMeter,
  };
}

export interface DirectSimplexInput {
  frequencyMHz: number;
  distanceKm: number;
  mountainHeightMeters?: number;
  txPowerWatts: number;
}

/**
 * Computes radio signal propagation time across a path in microseconds.
 */
export function calculateSignalTravelMicroseconds(distanceKm: number): number {
  assertPositiveFinite(distanceKm, 'distanceKm');
  return ((distanceKm * 1000) / SPEED_OF_LIGHT_M_S) * 1_000_000;
}

/**
 * Evaluates unassisted handheld-to-handheld simplex across a steep mountain ridge
 * without hilltop repeater gain. Combines ITU-R P.526 knife-edge diffraction with
 * thick-ridge terrain mass & valley ground clutter attenuation.
 */
export function calculateDirectSimplexBudget(
  input: DirectSimplexInput,
): LinkBudgetResult {
  const {
    frequencyMHz,
    distanceKm,
    mountainHeightMeters = DEFAULT_MOUNTAIN_OBSTRUCTION_METERS,
    txPowerWatts,
  } = input;
  assertPositiveFinite(distanceKm, 'distanceKm');
  assertFinite(mountainHeightMeters, 'mountainHeightMeters');

  const halfKm = distanceKm / 2;
  const wavelengthMeters = calculateWavelengthMeters(frequencyMHz);
  const quarterWaveMeters = wavelengthMeters / 4;
  const fresnelMidMeters = calculateFirstFresnelRadiusMeters(
    halfKm,
    halfKm,
    frequencyMHz,
  );
  const clearanceMeters = -mountainHeightMeters;
  const clearanceRatio = clearanceMeters / fresnelMidMeters;

  const fresnelV = calculateFresnelKirchhoffV(
    mountainHeightMeters,
    halfKm,
    halfKm,
    frequencyMHz,
  );
  const diffractionLossDb =
    calculateKnifeEdgeDiffractionLossDb(fresnelV) + VALLEY_MOUNTAIN_BLOCKAGE_DB;
  const fsplDb = calculateFreeSpacePathLossDb(distanceKm, frequencyMHz);
  const totalPathLossDb = fsplDb + diffractionLossDb;
  const txPowerDbm = wattsToDbm(txPowerWatts);
  const rxPowerDbm =
    txPowerDbm + HANDHELD_GAIN_DBI + HANDHELD_GAIN_DBI - totalPathLossDb;
  const fadeMarginDb = rxPowerDbm - SQUELCH_THRESHOLD_DBM;
  const squelchOpen = fadeMarginDb >= 0;
  const sMeter = formatSMeter(rxPowerDbm);

  return {
    wavelengthMeters,
    quarterWaveMeters,
    fresnelMidMeters,
    clearanceMeters,
    clearanceRatio,
    clearanceStatus: 'obstructed',
    fresnelV,
    diffractionLossDb,
    fsplDb,
    totalPathLossDb,
    txPowerDbm,
    rxPowerDbm,
    fadeMarginDb,
    squelchOpen,
    sMeter,
  };
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  if (value >= 1) {
    return 1;
  }
  return value;
}

export function getChapterIndexFromProgress(
  progress: number,
  totalChapters: number,
): number {
  if (totalChapters <= 1) {
    return 0;
  }
  const normalized = clamp01(progress);
  return Math.min(totalChapters - 1, Math.floor(normalized * totalChapters));
}

export function formatWavelength(meters: number): string {
  if (meters < 0.25) {
    return `${(meters * 100).toFixed(1)} cm`;
  }
  return `${meters.toFixed(2)} m`;
}

export function formatQuarterWave(meters: number): string {
  if (meters < 1) {
    return `${(meters * 100).toFixed(1)} cm`;
  }
  return `${meters.toFixed(2)} m`;
}

export function formatFrequencyMHz(frequencyMHz: number): string {
  if (frequencyMHz >= 1000) {
    return `${(frequencyMHz / 1000).toFixed(3)} GHz`;
  }
  return `${frequencyMHz.toFixed(3)} MHz`;
}
