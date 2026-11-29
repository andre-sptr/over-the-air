# Over the Air | How a Radio Signal Travels

Single-column interactive editorial RF explainer walking through how handheld radios (HTs) and hilltop repeaters work via 7 frameless inline 2D and 3D simulations, built for `https://radio.andresptr.site`.

Over the Air starts with an interactive speed-of-light signal ruler (`SignalRulerFigure`) and traces a single push-to-talk transmission across six chapters:

1. **01 The Push-to-Talk switch** (`#key-up`, `HandheldFigure`): Pressing the PTT switch, stabilizing the synthesizer, and keying up the handheld transceiver (`OrbitControls`, live OLED `CanvasTexture`, variable quarter-wave whip).
2. **02 Riding the carrier wave** (`#modulation`, `ModulationScopeFigure`): 2D dual-channel FM oscilloscope encoding baseband speech onto a constant-amplitude carrier wave.
3. **03 Leaving the wire** (`#radiation`, `RadiationFigure`): Matching 50-ohm RF energy into a resonant quarter-wave whip antenna with a 90-degree zenith radiation null.
4. **04 The mountain in the way** (`#propagation`, `FresnelTerrainFigure`): Interactive 3D terrain ridge, 1st Fresnel zone ellipsoid, and ITU-R P.526 knife-edge diffraction lab exploring span distance and Free-Space Path Loss.
5. **05 The hilltop repeater** (`#repeater`, `RepeaterStationFigure`): Hilltop duplexer with 6 copper cavity resonators isolating TX/RX onto an offset downlink across the valley.
6. **06 Back to voice: Simplex vs. Repeater** (`#reception`, `EndToEndLinkFigure`): End-to-end 3D diorama comparing blocked `DIRECT SIMPLEX` against `VIA REPEATER` (`Squelch: OPEN`, S-meter, live HT B acoustic rings), followed by `ExploreMoreSection` linking to **LinkSight RF Planner** (`https://rf.andresptr.site/`) and **AntennaLab 3D** (`https://antenna.andresptr.site/`).

## Physics & Audio Model

All RF metrics across the inline figure readouts, OLED `CanvasTexture` display, Chapter 04 Propagation Lab, and Chapter 06 Receiver S-Meter are computed in `src/lib/rfPhysics.ts`:

- Speed-of-light transit time (`calculateSignalTravelMicroseconds`): `t_us = (d_km * 1000 / 299,792,458) * 1e6`
- Wavelength: `lambda = 299,792,458 / (f_MHz * 1e6)`
- Quarter-wave whip length: `L_quarter = lambda / 4`
- First Fresnel zone radius at midpoint: `r1 = 17.32 * sqrt((d1 * d2) / (f_GHz * (d1 + d2)))`
- Free-Space Path Loss: `FSPL = 32.44 + 20 * log10(d_km) + 20 * log10(f_MHz)`
- ITU-R P.526 Knife-Edge Diffraction: `v = h * sqrt(2 * (d1 + d2) / (lambda * d1 * d2))`, `J(v) = 6.9 + 20 * log10(sqrt((v - 0.1)^2 + 1) + v - 0.1)` for `v > -0.78`
- Link Budget & VHF S-Meter (`calculateDirectSimplexBudget` & repeater link budget): includes TX power (`0.5 W` / `5 W`), antenna gains (`+2.15 dBi` + `+6.0 dBi`), feedline (`1.5 dB`) & duplexer (`2.0 dB`) insertion losses, and IARU S-units (`S9 = -93 dBm`, `6 dB/S-unit`)

Procedural Web Audio synthesis in `src/lib/rfAudio.ts` is strictly opt-in (muted by default) with zero external audio files.

## Keyboard Shortcuts

- `1` to `6`: Jump smoothly to Chapters 01 through 06
- `T`: Toggle Push-to-Talk (`Key Up Radio` / `Release PTT`; `Key Up Carrier` / `Mute Carrier` in Chapter 02)
- `M`: Toggle procedural Web Audio soundscape (`Enable RF audio (M)` / `Mute RF audio (M)`)
- `P`: Pause or resume 3D animation (`Pause 3D animation (P)` / `Resume 3D animation (P)`)
- `D`: Toggle Light/Dark editorial theme

## Architecture

- `src/figures/`: Seven inline simulations (`SignalRulerFigure.tsx`, `HandheldFigure.tsx`, `ModulationScopeFigure.tsx`, `RadiationFigure.tsx`, `FresnelTerrainFigure.tsx`, `RepeaterStationFigure.tsx`, `EndToEndLinkFigure.tsx`)
- `src/scene/`: Frameless `InlineStage3D.tsx` (`IntersectionObserver` WebGL context gating + 2D SVG fallbacks), `HandheldTransceiver.tsx`, `RadiationField.tsx`, `TerrainFresnelModel.tsx`, `RepeaterSummitModel.tsx`, `GroundContactShadow.tsx`, and `sceneMath.ts`
- `src/components/`: Editorial UI (`SiteHeader.tsx`, `EssayHero.tsx`, `EssayChapter.tsx`, `TldrBox.tsx`, `EquationBlock.tsx`, `DisclosureBox.tsx`, `FigureControlTray.tsx`, `ExploreMoreSection.tsx`, `Icons.tsx`)
- `src/hooks/` & `src/lib/`: `useActiveSection.ts`, `useKeyboardShortcuts.ts`, `useTheme.ts`, `rfPhysics.ts`, `rfAudio.ts`, and `theme.ts`

## Scripts

```bash
npm run dev        # Start local Vite dev server on 127.0.0.1:5173
npm run typecheck  # Run TypeScript compiler check
npm run lint       # Run ESLint across all TypeScript/TSX sources
npm test           # Run Vitest unit and DOM integration tests
npm run build      # Typecheck and output static bundle to dist/
npm run preview    # Preview built dist/ output on 127.0.0.1:4173
```

## Deployment Target

Static output in `dist/` deploys to `/opt/1panel/apps/openresty/openresty/www/sites/radio.andresptr.site/index`.
