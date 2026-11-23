# Design Direction: Over the Air

## Design Read
Reading this as: Interactive 3D editorial scrollytelling showcase for curious engineers, general readers, and portfolio reviewers, in an RF field-instrument editorial style, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Dials & Liveliness Levers
- **ENERGY 3**: Full-viewport live procedural 3D radio scene anchored behind crisp editorial typography, paired with an interactive Push-to-Talk switch, live band switching, TX power toggle, ITU-R P.526 propagation lab, Inspect 3D orbit mode, and opt-in procedural Web Audio cues.
- **RHYTHM 3**: Distinct composition per chapter across all six chapters: open-frame editorial hero masthead (Ch 01), left narrative + 2D FM oscilloscope (Ch 02), right narrative + 4-cell resonance readout (Ch 03), wide horizontal bottom propagation lab with sliders and elevation cross-section (Ch 04), left narrative + 3-stage duplexer frequency split (Ch 05), and right reception closing with S-meter, recovery actions, and collapsible engineering colophon (Ch 06).
- **MOTION 3**: Continuous `CatmullRomCurve3` 3D camera spline rail, smooth GPU-deformed terrain ridge lift, animated instanced RF wave-packets, dipole GLSL radiation shells, native CSS Scroll-Driven progress hairline (`animation-timeline: scroll(root)`), and scroll-snap `<dialog>` drawer, paired with `Pause 3D` / `Resume 3D` and strict `prefers-reduced-motion` static fallbacks.

## Decision Log (R-31)
- **Color Palette (Night Slate, Amber Carrier, & Status-Only Coral)**:
  - Canvas background `#0B0F14` and narrative panel `#121821` establish an obsidian field-oscilloscope contrast ground so luminous RF signal waveforms and Fresnel zones remain legible without glare.
  - Primary ink `#EEF2F6` (17.08:1 on `#0B0F14`) and secondary ink `#B0BCCB` (9.25:1 on `#121821`, 8.41:1 on `#18212E`) preserve long-form reading comfort above WCAG AA.
  - Single primary UI accent `#F2A649` (Carrier Amber, 8.76:1 text on `#121821`, 7.97:1 on `#18212E`, 9.45:1 `#0B0F14` text on `#F2A649`) marks TX transmission, active band/power controls, and focus indicators.
  - Secondary signal token `#67BFE0` (Demodulated Sky, 8.58:1 on `#121821`, 7.80:1 on `#18212E`) separates baseband speech and repeater downlink waves from uplink RF inside the 3D scene and oscilloscope.
  - Status-only token `#F07167` (Signal Fade Coral, 6.16:1 on `#121821`, 5.60:1 on `#18212E`) is restricted strictly to obstructed line-of-sight and closed squelch states, always paired with explicit text labels and geometric icons.
  - Control border `#5E738E` (3.67:1 on `#121821`) and range track `#6E85A3` (4.28:1 on `#18212E`) meet WCAG non-text contrast (>= 3.0:1).
- **Typography**:
  - `Newsreader` (variable editorial serif) sets chapter headings (`<h1>`, `<h2>`) and the wordmark `"Over the Air"` so the piece reads like an illustrated engineering essay rather than a generic dashboard.
  - `IBM Plex Sans` sets readable narrative paragraphs and control labels at fluid `clamp()` sizes.
  - `IBM Plex Mono` is restricted strictly to tabular RF numeric readouts (`tabular-nums`) and chapter indices (`01` to `06`).
- **Surface Discipline, Shadows, & Radii**:
  - Only the sticky header uses subtle translucency (`backdrop-filter: blur(8px)`); all chapter cards stay solid `#121821` without drop shadows so elevation is reserved exclusively for the floating Telemetry Dock and top-layer `<dialog>` drawer.
  - Crisp instrument corners (`2px` to `6px` radii) reinforce hardware authenticity without uniform pill buttons.
- **Ergonomics & Opt-In Audio**:
  - Desktop telemetry collapses cleanly in the bottom-right corner; mobile and tablet use a safe-area-aware bottom RF instrument bar with reserved footer bottom padding so content is never covered.
  - Procedural Web Audio cues start muted (`Sound: Off`) and only synthesize PTT clicks, squelch tails, and carrier monitor tones after explicit user opt-in.
- **Iconography & Wordmark**:
  - Typographic wordmark `"Over the Air"` avoids an assumed logo mark; browser tab icons reuse the shared `andresptr.site` brand favicon set (`favicon.ico`, `favicon-32.png`, `favicon.png`, `apple-icon.png`); all inline UI icons carry `aria-hidden="true"`.
