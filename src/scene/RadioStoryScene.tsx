import type { MutableRefObject } from 'react';
import type { ScrollStoryState } from '../hooks/useScrollStory';
import type {
  LinkBudgetResult,
  RfBandConfig,
  TxPowerWatts,
} from '../lib/rfPhysics';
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
  const whipHeight = 0.85 * band.whipScale + 0.45;
  const txTipOrigin: [number, number, number] = [
    TX_POSITION[0] + 0.27,
    TX_POSITION[1] + 1.62 + whipHeight,
    0,
  ];

  return (
    <>
      <color attach="background" args={['#0B0F14']} />
      <fog attach="fog" args={['#0B0F14', 20, 48]} />

      <hemisphereLight args={['#bfd6ef', '#111822', 0.95]} />
      <directionalLight position={[12, 18, 10]} intensity={1.4} color="#fff4e6" />
      <directionalLight position={[-12, 9, 10]} intensity={0.95} color="#9fc9ec" />
      <directionalLight position={[-12, 10, -8]} intensity={0.65} color="#7cb8e8" />
      <pointLight
        position={[txTipOrigin[0], txTipOrigin[1] + 0.5, 1.5]}
        intensity={isTransmitting ? 1.85 : 0.4}
        distance={9}
        color="#F2A649"
      />

      <CameraRig
        scrollStateRef={scrollStateRef}
        activeChapterIndex={activeChapterIndex}
        inspectMode={inspectMode}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <AtmosphereBackdrop />

      <HandheldTransceiver
        position={TX_POSITION}
        role="tx"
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
        band={band}
        isTransmitting={isTransmitting}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <RadiationField
        origin={txTipOrigin}
        whipHeight={whipHeight}
        isTransmitting={isTransmitting}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
      />

      <TerrainRepeaterLink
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
