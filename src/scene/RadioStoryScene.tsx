import type { MutableRefObject } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import type { ScrollStoryState } from '../hooks/useScrollStory';
import type {
  LinkBudgetResult,
  RfBandConfig,
  TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { AtmosphereBackdrop } from './AtmosphereBackdrop';
import { HandheldTransceiver } from './HandheldTransceiver';
import { ModulationBench } from './ModulationBench';
import { RadiationField } from './RadiationField';
import { TerrainRepeaterLink } from './TerrainRepeaterLink';
import { CameraRig } from './cameraRail';
import { RX_POSITION, TX_POSITION } from './sceneMath';

interface RadioStorySceneProps {
  scrollStateRef: MutableRefObject<ScrollStoryState>;
  activeChapterIndex: number;
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  inspectMode: boolean;
}

export function RadioStoryScene({
  scrollStateRef,
  activeChapterIndex,
  resolvedTheme,
  band,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  txPowerWatts,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  inspectMode,
}: RadioStorySceneProps) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  const whipHeight = 0.85 * band.whipScale + 0.45;
  const txTipOrigin: [number, number, number] = [
    TX_POSITION[0] + 0.27,
    TX_POSITION[1] + 1.62 + whipHeight,
    0,
  ];

  return (
    <>
      <color attach="background" args={[palette.canvasBg]} />
      <fog attach="fog" args={[palette.fogColor, 20, 58]} />

      <Environment
        key={resolvedTheme}
        resolution={256}
        frames={1}
        environmentIntensity={palette.envIntensity}
      >
        <Lightformer
          form="rect"
          intensity={resolvedTheme === 'light' ? 2.2 : 1.4}
          color="#ffffff"
          position={[0, 12, 4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[20, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={resolvedTheme === 'light' ? 1.6 : 1.15}
          color="#eff6ff"
          position={[-14, 6, 8]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[8, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={resolvedTheme === 'light' ? 1.25 : 0.95}
          color="#ccfbf1"
          position={[14, 5, -6]}
          rotation={[0, -Math.PI * 0.7, 0]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color={palette.skyGround}
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[24, 24, 1]}
        />
      </Environment>

      <hemisphereLight
        args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity]}
      />
      <directionalLight
        position={[14, 20, 12]}
        intensity={palette.keyLightIntensity}
        color={palette.keyLightColor}
      />
      <directionalLight
        position={[-12, 9, 10]}
        intensity={palette.fillLightIntensity}
        color={palette.fillLightColor}
      />
      <directionalLight
        position={[-10, 8, -10]}
        intensity={palette.rimLightIntensity}
        color={palette.rimLightColor}
      />
      <pointLight
        position={[txTipOrigin[0], txTipOrigin[1] + 0.5, 1.5]}
        intensity={isTransmitting ? 1.9 : 0.3}
        distance={11}
        color={palette.txAccent}
      />

      <CameraRig
        scrollStateRef={scrollStateRef}
        activeChapterIndex={activeChapterIndex}
        inspectMode={inspectMode}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <AtmosphereBackdrop palette={palette} />

      <HandheldTransceiver
        position={TX_POSITION}
        role="tx"
        palette={palette}
        band={band}
        active={isTransmitting}
        squelchOpen={linkBudget.squelchOpen}
        txPowerWatts={txPowerWatts}
        sUnits={linkBudget.sMeter.sUnits}
        sMeterLabel={linkBudget.sMeter.label}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <ModulationBench
        palette={palette}
        band={band}
        isTransmitting={isTransmitting}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <RadiationField
        origin={txTipOrigin}
        whipHeight={whipHeight}
        palette={palette}
        isTransmitting={isTransmitting}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <TerrainRepeaterLink
        palette={palette}
        band={band}
        linkBudget={linkBudget}
        distanceKm={distanceKm}
        ridgeOffsetMeters={ridgeOffsetMeters}
        isTransmitting={isTransmitting}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <HandheldTransceiver
        position={RX_POSITION}
        role="rx"
        palette={palette}
        band={band}
        active={isTransmitting}
        squelchOpen={linkBudget.squelchOpen}
        txPowerWatts={txPowerWatts}
        sUnits={linkBudget.sMeter.sUnits}
        sMeterLabel={linkBudget.sMeter.label}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />
    </>
  );
}
