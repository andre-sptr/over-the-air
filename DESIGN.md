# Design Direction: Over the Air

## Design Read
Precision RF Engineering Lab Monograph (`radio.andresptr.site`) guiding readers and engineers through how handheld transceivers (HTs) and hilltop repeaters work, pairing a dark-first instrument aesthetic with frameless inline 2D and 3D RF simulations.

## Layout & Interactive Grammar
- **Two-Column Monograph Shell (`.monograph-shell`)**: Single-column layout (`max-width: 860px`) below `1160px`; two-column grid (`240px` sticky `ChapterRail` + `minmax(0, 1fr)` main column up to `860px` with `48px` gap inside `min(1220px, calc(100% - 48px))`) at `1160px` and above.
- **Frosted Header & Mobile Drawer (`SiteHeader`)**: Sticky header (`backdrop-filter: blur(12px)`) showing the wordmark, live `TX / STBY` frequency pill, mid-breakpoint chapter links (`960px` to `1159px`), audio (`M`), pause (`P`), and theme (`D`) controls, plus a mobile `Contents` `<dialog>` drawer animated with `@starting-style` and `allow-discrete` transitions.
- **Sticky Desktop `ChapterRail` (`.chapter-rail`)**: `240px` sticky rail (`top: 82px`) with `Monograph sections` index (`00` Intro through `06`), synchronized `RF BENCH` telemetry card (`TX ACTIVE` / `TX STANDBY` toggle, frequency readout, `VHF` / `UHF` / `SHF` band selector, `Power`, `Span`, `Fresnel r1`, `RX dBm`, `S-Meter`), and keyboard shortcut legend (`1-6`, `T`, `M`, `P`, `D`).
- **Asymmetric Architectural Hero (`EssayHero`)**: `RF ARCHITECTURE MONOGRAPH // 01-06` masthead bar, `clamp(2.1rem, 4.4vw, 3.35rem)` display title (`max-width: 19ch`), subtitle, metadata strip, `Start at Chapter 01` CTA with live link snapshot chips, and a 2x3 chapter matrix roadmap (`1 col` below `640px`, `2 col` at `640px`, `3 col` at `900px`).
- **Editorial Measure & Technical Blocks**: `65ch` prose measure (`.essay-prose`, `.tldr-box`, `.disclosure-box`, `.equation-block`) with `CHAPTER 0X // ...` kicker dividers, `TL;DR` summary boxes, monospace equation blocks with inline SVG radical (`.eq-rad-svg`), and rotating chevron disclosures.
- **Instrument Bay Container (`FigureConsole`)**: Full-width `860px` `.chapter-figure-slot` bay with `.figure-console-header` (`FIG 00` to `FIG 06`, uppercase title, toned `.figure-console-badge`), `.figure-console-stage` (`--stage-well` with four `.console-corner` bracket reticles), and `.figure-console-deck` hosting `.control-tray`.

## Seven Inline Simulations
- **`FIG 00` (`SignalRulerFigure` / `PROPAGATION VELOCITY`)**: 2D high-DPI canvas (`760 x 196`, 2x DPR) with calibrated major/minor graticule and live speed-of-light transit pulse (`c = 299,792,458 m/s`, `33.4 us` across `10 km`) triggered by `Send Signal`.
- **`FIG 01` (`HandheldFigure` / `HANDHELD TRANSCEIVER CHASSIS`)**: 3D handheld transceiver (`OrbitControls`, live OLED `CanvasTexture` wash, PTT microswitch animation, variable quarter-wave whip) with `Release PTT` / `Key Up Radio`, band buttons, and blueprint SVG fallback.
- **`FIG 02` (`ModulationScopeFigure` / `DUAL-CHANNEL FM OSCILLOSCOPE`)**: 2D 60fps oscilloscope (`760 x 232`, 2x DPR) with minor/major reticle, axis calibration ticks, live voice pitch slider, and dual-pass voice/FM carrier traces.
- **`FIG 03` (`RadiationFigure` / `QUARTER-WAVE RADIATION FIELD`)**: 3D dipole torus radiation pattern (`RadiationField` GLSL shader + expanding equatorial rings) demonstrating the 90-degree zenith null, backed by a polar azimuth/elevation SVG fallback.
- **`FIG 04` (`FresnelTerrainFigure` / `1ST FRESNEL ZONE & DIFFRACTION`)**: 3D GPU-deformed terrain ridge and 1st Fresnel zone ellipsoid synced with a 2D elevation profile (`FresnelProfileSvg`) and ITU-R P.526 diffraction controls (`Central Ridge Offset`, `Clear (>= 60% r1)`, `Fresnel Intrusion`, `LOS Obstructed`).
- **`FIG 05` (`RepeaterStationFigure` / `HILLTOP REPEATER & DUPLEXER`)**: 3D hilltop repeater station with 6 copper cavity duplexer resonators (`3 RX CAV` / `3 TX CAV`) and an `Inspect Cavities` camera preset.
- **`FIG 06` (`EndToEndLinkFigure` / `VALLEY-TO-VALLEY RF LINK`)**: Valley-mountain-valley 3D diorama comparing `Direct Simplex` (`Squelch: CLOSED`) against `Via Repeater` (`Squelch: OPEN`, calibrated 10-bar `.smeter-unit` with `S1` to `+20` scale, and HT B acoustic rings).

## Color & Typography Tokens
- **Dark-First Default (`:root`, `color-scheme: dark`, `meta[name="theme-color"] = #090B10`)**:
  - Page Ground `#090B10`, Surface Card `#10141D`, Elevated `#161C28`, Stage Well `#0B0F17`, Frosted Header `rgba(9, 11, 16, 0.82)`.
  - Hairline Border `#1E2636`, Control Border `#2C384F`, Slider Track `#263145`.
  - Heading Ink `#F1F5F9`, Prose Ink `#CBD5E1`, Muted Ink `#8492A8`.
  - RF Signal Accents: TX/Uplink Cyan Blue `#38BDF8` (`rgba(56, 189, 248, 0.12)` bg / `0.42` border), RX/Repeater Teal `#2DD4BF` (`rgba(45, 212, 191, 0.12)` / `0.42`), Marginal/Standby Amber `#F59E0B` (`rgba(245, 158, 11, 0.14)` / `0.45`), Obstructed/Simplex Red `#F87171` (`rgba(248, 113, 113, 0.14)` / `0.45`).
- **Daylight Blueprint Light Mode (`:root[data-theme='light']`, toggled via header button or shortcut `D`, `localStorage` key `color-scheme`)**:
  - Page Ground `#F7F8FA`, Surface Card `#FFFFFF`, Elevated `#EEF2F7`, Stage Well `#F0F4F9`, Frosted Header `rgba(247, 248, 250, 0.84)`.
  - Hairline Border `#DCE3EE`, Control Border `#CBD5E1`.
  - Heading Ink `#0F172A`, Prose Ink `#334155`, Muted Ink `#59667C`.
  - RF Signal Accents: TX Blue `#026AA2`, RX Teal `#0F766E`, Marginal Amber `#B45309`, Obstructed Red `#BE123C`.
- **Typography**:
  - `Hanken Grotesk Variable` (`--font-display`) for display headlines, section headings, navigation, UI chrome, and long-form technical prose.
  - `IBM Plex Mono` (`--font-mono`, weights `400`, `500`, `600`) with `font-variant-numeric: tabular-nums` (`.mono-num`) for uppercase tinted action buttons, RF telemetry tables, console headers, and equation blocks.

## Micro-Interactions & Accessibility
- **Scroll Progress & Motion**: Fixed `2px` `.scroll-progress-bar` driven by CSS `animation-timeline: scroll(root)` when `prefers-reduced-motion: no-preference`, plus `prefers-reduced-motion: reduce` overrides collapsing transition/animation durations.
- **Tactile Controls & Touch Targets**: `scale(0.97)` active press feedback across header, rail, hero CTA, and `.mono-btn` controls; hover elevation gated behind `@media (hover: hover) and (pointer: fine)`; `min-height: 44px` enforced on mobile `.mono-btn` (`<= 639px`), `.header-menu-btn`, and `.dialog-chapter-link`.
- **Range Sliders**: Custom webkit/moz track progress gradient computed from `--control-value`, `--attr-min`, and `--attr-max` with `40px` hit target height.

## WebGL Safety & Copy Discipline
- **WebGL Lifecycle (`InlineStage3D`)**: Transparent (`gl.alpha = true`) ACES Filmic canvases with procedural `<Lightformer>` studio fills (zero external HDRI or `.glb` asset fetches), gated by `IntersectionObserver` (`rootMargin: 360px 0px`) so off-viewport contexts dispose cleanly via `gl.dispose()`, paired with `webglcontextlost` handling, `StageErrorBoundary`, and per-figure blueprint 2D SVG fallbacks.
- **Copywriting & Iconography Discipline**: Zero em dashes and zero emojis across UI copy and documentation; all UI icons and disclosure chevrons use stroke-consistent inline SVG (`src/components/Icons.tsx`).
