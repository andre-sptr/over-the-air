import { describe, expect, it } from 'vitest';
import {
  BANDS_BY_ID,
  DEFAULT_LINK_PARAMS,
  calculateFirstFresnelRadiusMeters,
  calculateFreeSpacePathLossDb,
  calculateFresnelKirchhoffV,
  calculateKnifeEdgeDiffractionLossDb,
  calculateLinkBudget,
  calculateDirectSimplexBudget,
  calculateQuarterWaveMeters,
  calculateSignalTravelMicroseconds,
  calculateWavelengthMeters,
  clamp01,
  formatFrequencyMHz,
  formatQuarterWave,
  formatSMeter,
  formatWavelength,
  getChapterIndexFromProgress,
  wattsToDbm,
} from './rfPhysics';

describe('rfPhysics calculations', () => {
  it('computes accurate wavelength and quarter-wave whip length for VHF 146.52 MHz', () => {
    const wavelength = calculateWavelengthMeters(BANDS_BY_ID.vhf.frequencyMHz);
    const quarterWave = calculateQuarterWaveMeters(BANDS_BY_ID.vhf.frequencyMHz);

    expect(wavelength).toBeCloseTo(2.0461, 3);
    expect(quarterWave).toBeCloseTo(0.5115, 3);
    expect(formatWavelength(wavelength)).toBe('2.05 m');
    expect(formatQuarterWave(quarterWave)).toBe('51.2 cm');
  });

  it('computes UHF 433.92 MHz and 2.437 GHz wavelengths and formats compact bands in cm', () => {
    const uhfWave = calculateWavelengthMeters(BANDS_BY_ID.uhf.frequencyMHz);
    const shfWave = calculateWavelengthMeters(BANDS_BY_ID.shf.frequencyMHz);

    expect(uhfWave).toBeCloseTo(0.6909, 3);
    expect(shfWave).toBeCloseTo(0.123, 3);
    expect(formatWavelength(uhfWave)).toBe('0.69 m');
    expect(formatWavelength(shfWave)).toBe('12.3 cm');
    expect(formatQuarterWave(calculateQuarterWaveMeters(2437))).toBe('3.1 cm');
  });

  it('computes Free-Space Path Loss across 10 km accurately', () => {
    const vhfFspl = calculateFreeSpacePathLossDb(10, 146.52);
    const shfFspl = calculateFreeSpacePathLossDb(10, 2437);

    expect(vhfFspl).toBeCloseTo(95.76, 1);
    expect(shfFspl).toBeCloseTo(120.18, 1);
    expect(shfFspl).toBeGreaterThan(vhfFspl);
  });

  it('computes 1st Fresnel zone radius at midpoint (5 km + 5 km) and narrows at higher frequencies', () => {
    const vhfFresnel = calculateFirstFresnelRadiusMeters(5, 5, 146.52);
    const uhfFresnel = calculateFirstFresnelRadiusMeters(5, 5, 433.92);
    const shfFresnel = calculateFirstFresnelRadiusMeters(5, 5, 2437);

    expect(vhfFresnel).toBeCloseTo(71.54, 1);
    expect(uhfFresnel).toBeCloseTo(41.58, 1);
    expect(shfFresnel).toBeCloseTo(17.54, 1);
    expect(vhfFresnel).toBeGreaterThan(uhfFresnel);
    expect(uhfFresnel).toBeGreaterThan(shfFresnel);
  });

  it('rejects zero, negative, or non-finite inputs', () => {
    expect(() => calculateWavelengthMeters(0)).toThrow(RangeError);
    expect(() => calculateFreeSpacePathLossDb(-5, 146.52)).toThrow(RangeError);
    expect(() => calculateFirstFresnelRadiusMeters(5, Number.NaN, 433.92)).toThrow(
      RangeError,
    );
    expect(() => calculateKnifeEdgeDiffractionLossDb(Number.POSITIVE_INFINITY)).toThrow(
      RangeError,
    );
  });

  it('clamps scroll progress and maps chapters safely at boundaries', () => {
    expect(clamp01(-0.3)).toBe(0);
    expect(clamp01(0.45)).toBe(0.45);
    expect(clamp01(1.4)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);

    expect(getChapterIndexFromProgress(0, 6)).toBe(0);
    expect(getChapterIndexFromProgress(0.51, 6)).toBe(3);
    expect(getChapterIndexFromProgress(1, 6)).toBe(5);
    expect(getChapterIndexFromProgress(0.9, 1)).toBe(0);
  });

  it('computes ITU-R P.526 knife-edge diffraction loss accurately across clearance regimes', () => {
    expect(calculateKnifeEdgeDiffractionLossDb(-0.85)).toBe(0);
    expect(calculateKnifeEdgeDiffractionLossDb(0)).toBeCloseTo(6.033, 2);

    const vLow = calculateFresnelKirchhoffV(10, 5, 5, 433.92);
    const vHigh = calculateFresnelKirchhoffV(50, 5, 5, 433.92);
    expect(vHigh).toBeGreaterThan(vLow);
    expect(calculateKnifeEdgeDiffractionLossDb(vHigh)).toBeGreaterThan(
      calculateKnifeEdgeDiffractionLossDb(vLow),
    );
  });

  it('evaluates full link budget across defaults, TX power steps, and squelch closure', () => {
    expect(wattsToDbm(5)).toBeCloseTo(36.99, 2);
    expect(wattsToDbm(0.5)).toBeCloseTo(26.99, 2);

    for (const band of Object.values(BANDS_BY_ID)) {
      const clearLink = calculateLinkBudget({
        frequencyMHz: band.frequencyMHz,
        ...DEFAULT_LINK_PARAMS,
      });
      expect(clearLink.clearanceStatus).toBe('clear');
      expect(clearLink.squelchOpen).toBe(true);
    }

    const highPower = calculateLinkBudget({
      frequencyMHz: 146.52,
      distanceKm: 10,
      ridgeOffsetMeters: -45,
      txPowerWatts: 5,
    });
    const lowPower = calculateLinkBudget({
      frequencyMHz: 146.52,
      distanceKm: 10,
      ridgeOffsetMeters: -45,
      txPowerWatts: 0.5,
    });
    expect(highPower.rxPowerDbm - lowPower.rxPowerDbm).toBeCloseTo(10.0, 2);
    expect(highPower.fadeMarginDb - lowPower.fadeMarginDb).toBeCloseTo(10.0, 2);

    const closedLink = calculateLinkBudget({
      frequencyMHz: BANDS_BY_ID.shf.frequencyMHz,
      distanceKm: 25,
      ridgeOffsetMeters: 80,
      txPowerWatts: 0.5,
    });
    expect(closedLink.clearanceStatus).toBe('obstructed');
    expect(closedLink.squelchOpen).toBe(false);
    expect(closedLink.fadeMarginDb).toBeLessThan(0);
  });

  it('formats VHF S-meter readings and frequencies cleanly', () => {
    expect(formatSMeter(-93).label).toBe('S9');
    expect(formatSMeter(-83).label).toBe('S9+10');
    expect(formatSMeter(-99).label).toBe('S8');
    expect(formatSMeter(-150).label).toBe('S0');
    expect(formatFrequencyMHz(146.52)).toBe('146.520 MHz');
    expect(formatFrequencyMHz(2437)).toBe('2.437 GHz');
  });

  it('computes speed-of-light RF transit time and blocked direct simplex vs repeater link', () => {
    expect(calculateSignalTravelMicroseconds(10)).toBeCloseTo(33.36, 1);
    expect(() => calculateSignalTravelMicroseconds(0)).toThrow(RangeError);

    for (const band of Object.values(BANDS_BY_ID)) {
      const direct = calculateDirectSimplexBudget({
        frequencyMHz: band.frequencyMHz,
        distanceKm: DEFAULT_LINK_PARAMS.distanceKm,
        txPowerWatts: DEFAULT_LINK_PARAMS.txPowerWatts,
      });
      const viaRepeater = calculateLinkBudget({
        frequencyMHz: band.frequencyMHz,
        ...DEFAULT_LINK_PARAMS,
      });

      expect(direct.clearanceStatus).toBe('obstructed');
      expect(direct.squelchOpen).toBe(false);
      expect(direct.fadeMarginDb).toBeLessThan(0);
      expect(viaRepeater.squelchOpen).toBe(true);
      expect(viaRepeater.rxPowerDbm).toBeGreaterThan(direct.rxPowerDbm + 40);
    }
  });
});
