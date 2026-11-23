# Over the Air | How a Radio Signal Travels

Interactive 3D RF scrollytelling experience built for `https://radio.andresptr.site`.

Over the Air traces a single push-to-talk transmission across six chapters:

1. **01 Key-Up**: Pressing the PTT switch, stabilizing the synthesizer, and keying up the handheld transceiver.
2. **02 Modulation**: Encoding low-frequency baseband speech onto a constant-amplitude FM carrier wave.
3. **03 Radiation**: Matching 50-ohm RF energy into a resonant quarter-wave whip antenna with a zenith radiation null.
4. **04 Propagation**: Interactive ITU-R P.526 knife-edge diffraction lab exploring span distance, 1st Fresnel zone clearance, and Free-Space Path Loss.
5. **05 Repeater**: Hilltop duplexer cavity isolation, shifting uplink signals onto an offset downlink across the valley.
6. **06 Reception**: Squelch threshold gating (`-120 dBm`), S-meter reading, FM demodulation back to audio, and a direct bridge to LinkSight RF link planning.

## Physics & Audio Model

All RF metrics in the telemetry dock, LCD textures, Chapter 04 Propagation Lab, and Chapter 06 Receiver S-Meter are computed in `src/lib/rfPhysics.ts`:

- Wavelength: `lambda = 299,792,458 / (f_MHz * 1e6)`
- Quarter-wave whip length: `L_quarter = lambda / 4`
- First Fresnel zone radius at midpoint: `r1 = 17.32 * sqrt((d1 * d2) / (f_GHz * (d1 + d2)))`
- Free-Space Path Loss: `FSPL = 32.44 + 20 * log10(d_km) + 20 * log10(f_MHz)`
- ITU-R P.526 Knife-Edge Diffraction: `v = h * sqrt(2 * (d1 + d2) / (lambda * d1 * d2))`, `J(v) = 6.9 + 20 * log10(sqrt((v - 0.1)^2 + 1) + v - 0.1)` for `v > -0.78`
- Link Budget & VHF S-Meter: includes TX power (`0.5 W` / `5 W`), antenna gains (`+2.15 dBi` + `+6.0 dBi`), feedline (`1.5 dB`) & duplexer (`2.0 dB`) insertion losses, and IARU S-units (`S9 = -93 dBm`, `6 dB/S-unit`)

Procedural Web Audio synthesis in `src/lib/rfAudio.ts` is strictly opt-in (muted by default) with zero external audio files.

## Keyboard Shortcuts

- `1` to `6`: Jump smoothly to Chapters 01 through 06
- `T`: Toggle Push-to-Talk (`Key Up Radio` / `Release PTT`)
- `M`: Toggle procedural Web Audio soundscape (`Sound: Off` / `Sound: On`)
- `P`: Pause or resume 3D animation (`Pause 3D` / `Resume 3D`)

## Architecture

- `src/scene/cameraRail.ts`: `CatmullRomCurve3` camera & lookAt splines, pointer parallax, and optional OrbitControls `Inspect 3D` mode
- `src/scene/HandheldTransceiver.tsx`: Beveled handheld geometry, dynamic `CanvasTexture` LCD, and RX speaker acoustic rings
- `src/scene/ModulationBench.tsx`: Real-time pre-allocated 3D ribbon waveforms
- `src/scene/RadiationField.tsx`: Custom GLSL dipole torus shader (`sin(theta)^2` pattern) + standing-wave whip glow
- `src/scene/TerrainRepeaterLink.tsx`: GPU-deformed topographic contour terrain, custom GLSL Fresnel ellipsoid, instanced RF wave-packets, and hilltop duplexer repeater station
- `src/scene/AtmosphereBackdrop.tsx`: Sky gradient dome, deterministic starfield, and site survey anchors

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
