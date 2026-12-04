export type ResolvedTheme = 'light' | 'dark';
export type ThemeOverride = ResolvedTheme | null;

export const THEME_STORAGE_KEY = 'color-scheme';

export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  dark: '#090B10',
  light: '#F7F8FA',
};

export interface SceneThemePalette {
  canvasBg: string;
  stageWellBg: string;
  scopeGridMajor: string;
  scopeGridMinor: string;
  scopeGlowTx: string;
  scopeGlowRx: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyLightColor: string;
  keyLightIntensity: number;
  fillLightColor: string;
  fillLightIntensity: number;
  rimLightColor: string;
  rimLightIntensity: number;
  envIntensity: number;
  exposure: number;
  txAccent: string;
  rxAccent: string;
  marginalAccent: string;
  obstructedAccent: string;
  chassisBody: string;
  chassisBezel: string;
  chassisGrip: string;
  chassisMetal: string;
  chassisTrim: string;
  whipMaterial: string;
  terrainValley: string;
  terrainRidge: string;
  terrainSlope: string;
  terrainContour: string;
  terrainSpurContour: string;
  terrainContourStrength: number;
  terrainHillshadeStrength: number;
  repeaterPad: string;
  repeaterShelter: string;
  repeaterTrim: string;
  repeaterRack: string;
  repeaterMast: string;
  repeaterRadome: string;
  repeaterCavity: string;
  directBlockedLine: string;
  lcdBg: string;
  lcdBorderIdle: string;
  lcdTextPrimary: string;
  lcdTextMuted: string;
  lcdSegOff: string;
  lcdTxAccent: string;
  lcdRxAccent: string;
  svgBg: string;
  svgGrid: string;
  svgTerrainFill: string;
  svgTerrainStroke: string;
  svgTower: string;
  svgRadioFill: string;
  svgInkMuted: string;
  useAdditiveBlending: boolean;
  groundShadowColor: string;
  groundShadowOpacity: number;
}

export const SCENE_THEME_PALETTES: Record<ResolvedTheme, SceneThemePalette> = {
  light: {
    canvasBg: '#F7F8FA',
    stageWellBg: '#F0F4F9',
    scopeGridMajor: 'rgba(15, 23, 42, 0.12)',
    scopeGridMinor: 'rgba(15, 23, 42, 0.05)',
    scopeGlowTx: 'rgba(2, 106, 162, 0.18)',
    scopeGlowRx: 'rgba(15, 118, 110, 0.16)',
    hemiSky: '#FFFFFF',
    hemiGround: '#CBD5E1',
    hemiIntensity: 1.22,
    keyLightColor: '#FFFFFF',
    keyLightIntensity: 1.9,
    fillLightColor: '#DBEAFE',
    fillLightIntensity: 0.95,
    rimLightColor: '#D1FAE5',
    rimLightIntensity: 0.72,
    envIntensity: 0.96,
    exposure: 1.05,
    txAccent: '#026AA2',
    rxAccent: '#0F766E',
    marginalAccent: '#B45309',
    obstructedAccent: '#BE123C',
    chassisBody: '#263040',
    chassisBezel: '#17202D',
    chassisGrip: '#111827',
    chassisMetal: '#94A3B8',
    chassisTrim: '#475569',
    whipMaterial: '#1F2937',
    terrainValley: '#E4EAF2',
    terrainRidge: '#C5D1E0',
    terrainSlope: '#D4E6F4',
    terrainContour: '#5C6F87',
    terrainSpurContour: '#026AA2',
    terrainContourStrength: 0.5,
    terrainHillshadeStrength: 0.26,
    repeaterPad: '#D1D5DB',
    repeaterShelter: '#E5E7EB',
    repeaterTrim: '#9CA3AF',
    repeaterRack: '#374151',
    repeaterMast: '#4B5563',
    repeaterRadome: '#F9FAFB',
    repeaterCavity: '#C27430',
    directBlockedLine: '#BE123C',
    lcdBg: '#0B1220',
    lcdBorderIdle: '#475569',
    lcdTextPrimary: '#F8FAFC',
    lcdTextMuted: '#94A3B8',
    lcdSegOff: '#1E293B',
    lcdTxAccent: '#38BDF8',
    lcdRxAccent: '#2DD4BF',
    svgBg: '#F0F4F9',
    svgGrid: '#DCE3EE',
    svgTerrainFill: '#DCE4EF',
    svgTerrainStroke: '#59667C',
    svgTower: '#1E293B',
    svgRadioFill: '#FFFFFF',
    svgInkMuted: '#59667C',
    useAdditiveBlending: false,
    groundShadowColor: '#4B5563',
    groundShadowOpacity: 0.24,
  },
  dark: {
    canvasBg: '#090B10',
    stageWellBg: '#0B0F17',
    scopeGridMajor: 'rgba(148, 163, 184, 0.16)',
    scopeGridMinor: 'rgba(148, 163, 184, 0.06)',
    scopeGlowTx: 'rgba(56, 189, 248, 0.28)',
    scopeGlowRx: 'rgba(45, 212, 191, 0.26)',
    hemiSky: '#CFE4FA',
    hemiGround: '#0B0F17',
    hemiIntensity: 0.96,
    keyLightColor: '#F9FAFB',
    keyLightIntensity: 1.78,
    fillLightColor: '#7DD3FC',
    fillLightIntensity: 1.0,
    rimLightColor: '#5EEAD4',
    rimLightIntensity: 0.72,
    envIntensity: 0.88,
    exposure: 1.12,
    txAccent: '#38BDF8',
    rxAccent: '#2DD4BF',
    marginalAccent: '#F59E0B',
    obstructedAccent: '#F87171',
    chassisBody: '#2A3445',
    chassisBezel: '#171F2C',
    chassisGrip: '#0D1117',
    chassisMetal: '#B4C2D4',
    chassisTrim: '#475569',
    whipMaterial: '#1F2937',
    terrainValley: '#111824',
    terrainRidge: '#1E2B3E',
    terrainSlope: '#19324A',
    terrainContour: '#4A6382',
    terrainSpurContour: '#38BDF8',
    terrainContourStrength: 0.58,
    terrainHillshadeStrength: 0.32,
    repeaterPad: '#1F2937',
    repeaterShelter: '#2A3546',
    repeaterTrim: '#4B5563',
    repeaterRack: '#131B27',
    repeaterMast: '#9CA3AF',
    repeaterRadome: '#E5E7EB',
    repeaterCavity: '#D98E45',
    directBlockedLine: '#F87171',
    lcdBg: '#070B12',
    lcdBorderIdle: '#334155',
    lcdTextPrimary: '#F3F4F6',
    lcdTextMuted: '#9CA3AF',
    lcdSegOff: '#1B2535',
    lcdTxAccent: '#38BDF8',
    lcdRxAccent: '#2DD4BF',
    svgBg: '#0B0F17',
    svgGrid: '#1E2636',
    svgTerrainFill: '#141D2B',
    svgTerrainStroke: '#4B6180',
    svgTower: '#CBD5E1',
    svgRadioFill: '#10141D',
    svgInkMuted: '#8492A8',
    useAdditiveBlending: true,
    groundShadowColor: '#000000',
    groundShadowOpacity: 0.44,
  },
};
