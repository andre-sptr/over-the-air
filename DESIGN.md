# Design Direction: Over the Air

## Design Read
Reading this as: An interactive editorial RF explainer walking curious readers and engineers through how handheld radios (HTs) and hilltop repeaters work, modeled on single-column technical journalism (`perthirtysix.com/how-the-heck-does-gps-work`) with frameless inline 2D and 3D simulations.

## Architecture & Interactive Grammar
- **Editorial Reading Column**: Centered single-column measure (`max-width: 640px`), generous vertical cadence, editorial drop cap on the opening paragraph, `#F9FAFB` `TL;DR` summary boxes, centered display math equations, and collapsible chevron deep-dive disclosures.
- **Seven Inline Simulations**:
  - **Intro (`SignalRulerFigure`)**: 2D high-DPI canvas showing speed-of-light RF transit (`c = 299,792,458 m/s`, `33.4 μs` across `10 km`) with `SEND SIGNAL`.
  - **Chapter 01 (`HandheldFigure`)**: Frameless inline 3D handheld transceiver (`OrbitControls`, live OLED `CanvasTexture`, PTT microswitch animation, variable quarter-wave whip).
  - **Chapter 02 (`ModulationScopeFigure`)**: 2D 60fps dual-channel FM oscilloscope with live voice pitch slider and carrier frequency compression.
  - **Chapter 03 (`RadiationFigure`)**: Frameless inline 3D dipole torus radiation pattern (`RadiationField` GLSL shader + expanding equatorial rings) demonstrating the 90-degree zenith null.
  - **Chapter 04 (`FresnelTerrainFigure`)**: Frameless inline 3D GPU-deformed terrain ridge + 1st Fresnel zone ellipsoid synced with a 2D elevation profile and ITU-R P.526 diffraction controls.
  - **Chapter 05 (`RepeaterStationFigure`)**: Frameless inline 3D hilltop repeater station with 6 copper cavity duplexer resonators and an `INSPECT CAVITIES` camera zoom preset.
  - **Chapter 06 (`EndToEndLinkFigure`)**: Complete valley-mountain-valley 3D diorama comparing `DIRECT SIMPLEX` (blocked red ray, `Squelch: CLOSED`) against `VIA REPEATER` (`Squelch: OPEN`, S-meter, live HT B acoustic rings).
- **WebGL Safety (`InlineStage3D`)**: Transparent (`gl.alpha = true`) canvases gated by `IntersectionObserver` (`rootMargin: 360px 0px`) so at most 1 to 2 WebGL contexts stay active at once, backed by per-figure 2D SVG fallbacks.

## Color & Typography Tokens
- **Light Mode (Editorial Paper Default)**:
  - Page Ground `#FFFFFF`, Surface Card `#F9FAFB`, Elevated `#F3F4F6`, Hairline Border `#E5E7EB`.
  - Heading Ink `#111827`, Prose Ink `#374151`, Muted Ink `#6B7280`.
  - Tinted Control Palette: TX/Uplink Blue `#1D4ED8` on `#EFF6FF` (`#BFDBFE`), RX/Repeater Emerald `#047857` on `#ECFDF5` (`#A7F3D0`), Marginal/Cavity Amber `#B45309` on `#FFFBEB` (`#FDE68A`), Obstructed/Simplex Red `#B91C1C` on `#FEF2F2` (`#FECACA`).
- **Dark Mode (Optional via Header / Shortcut `D`)**:
  - Page Ground `#0E1117`, Surface Card `#161B24`, Elevated `#1E2532`, Hairline Border `#262E3D`.
  - Heading Ink `#F3F4F6`, Prose Ink `#D1D5DB`, Muted Ink `#9CA3AF`.
- **Typography**:
  - `Hanken Grotesk Variable` for display titles, section headings, navigation, and UI chrome.
  - `Source Serif 4 Variable` (normal + italic) for long-form editorial prose and display math variables.
  - `IBM Plex Mono` (`400/500/600`) for uppercase tinted simulation buttons, tabular RF telemetry, and equation constants.
- **Copywriting & Iconography Discipline**:
  - Zero em dashes across UI copy and documentation.
  - Zero emojis or Unicode symbol icons; all icons and disclosure chevrons use stroke-consistent inline SVG.
