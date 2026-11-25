# Design Direction: Over the Air

## Design Read
Reading this as: Interactive 3D RF scrollytelling showcase for curious engineers, general readers, and portfolio reviewers, in a Precision Lab clean industrial instrument style, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Dials & Liveliness Levers
- **ENERGY 3**: Full-viewport live procedural 3D radio scene with studio cyclorama lighting and Lightformer reflections, paired with interactive Push-to-Talk switching, live band presets, TX power toggle, ITU-R P.526 propagation lab, Inspect 3D orbit mode, Light/Dark theme switching, and opt-in procedural Web Audio cues.
- **RHYTHM 3**: Distinct composition per chapter across all six chapters: open-frame hero masthead (Ch 01), left narrative + 2D FM oscilloscope (Ch 02), right narrative + 4-cell resonance readout (Ch 03), wide horizontal bottom propagation lab with sliders and elevation cross-section (Ch 04), left narrative + 3-stage duplexer frequency split (Ch 05), and right reception closing with S-meter, recovery actions, and collapsible engineering colophon (Ch 06).
- **MOTION 3**: Continuous `CatmullRomCurve3` 3D camera spline rail, smooth GPU-deformed hillshaded terrain ridge lift, animated instanced RF pulse capsules, dipole GLSL radiation shells, native CSS Scroll-Driven progress hairline (`animation-timeline: scroll(root)`), and scroll-snap `<dialog>` drawer, paired with `Pause 3D` / `Resume 3D` and strict `prefers-reduced-motion` static fallbacks.

## Decision Log (R-31)
- **Color Palette (Precision Lab: Studio Neutral, Cobalt Carrier, Spectrum Teal, & Status-Only Red/Amber)**:
  - **Light Mode (Studio Instrument)**:
    - Canvas `#F6F8FB`, solid panel `#FFFFFF`, elevated surface `#F1F5F9`, hairline border `#E2E8F0`.
    - Primary ink `#0F172A` (`16.78:1` on `#F6F8FB`, `17.85:1` on `#FFFFFF`) and secondary ink `#475569` (`7.58:1` on `#FFFFFF`, `6.92:1` on `#F1F5F9`).
    - Primary TX accent Cobalt Blue `#1D4ED8` (`6.70:1` on `#FFFFFF`, `6.12:1` on `#F1F5F9`, `#FFFFFF` ink on `#1D4ED8` `6.70:1`, hover `#1E40AF` `8.72:1`).
    - Secondary RX signal Spectrum Teal `#0F766E` (`5.47:1` on `#FFFFFF`, `5.00:1` on `#F1F5F9`).
    - Status tokens: Fresnel Marginal Amber `#B45309` (`5.02:1` on `#FFFFFF`, `4.58:1` on `#F1F5F9`) and LOS Obstructed Red `#B91C1C` (`6.47:1` on `#FFFFFF`, `5.91:1` on `#F1F5F9`), always paired with geometric icons and explicit text labels.
    - Non-text control borders `#64748B` (`4.76:1` on `#FFFFFF`) and range slider track `#64748B` (`4.34:1` on `#F1F5F9`) exceed WCAG 3.0:1.
  - **Dark Mode (Graphite Telemetry)**:
    - Canvas `#0B0F15`, solid panel `#121822`, elevated surface `#1A2230`, hairline border `#222C3B`.
    - Primary ink `#F1F5F9` (`17.53:1` on `#0B0F15`, `16.25:1` on `#121822`) and secondary ink `#94A3B8` (`6.94:1` on `#121822`, `6.23:1` on `#1A2230`).
    - Primary TX accent Cobalt Sky `#60A5FA` (`7.00:1` on `#121822`, `6.28:1` on `#1A2230`, `#0B0F15` ink on `#60A5FA` `7.55:1`, hover `#93C5FD` `10.65:1`).
    - Secondary RX signal Spectrum Teal `#2DD4BF` (`9.56:1` on `#121822`, `8.58:1` on `#1A2230`).
    - Status tokens: Marginal `#FBBF24` (`10.67:1` on `#121822`) and Obstructed `#F87171` (`6.44:1` on `#121822`, `5.77:1` on `#1A2230`).
    - Non-text control borders `#64748B` (`3.74:1` on `#121822`) and range slider track `#7B8FA8` (`4.82:1` on `#1A2230`) exceed WCAG 3.0:1.
- **Typography**:
  - `Plus Jakarta Sans` (variable geometric sans) sets crisp modern-tech display headings (`<h1>`, `<h2>`) and the wordmark `"Over the Air"`.
  - `IBM Plex Sans` sets readable narrative prose and controls at fluid `clamp()` sizes.
  - `IBM Plex Mono` is restricted strictly to tabular RF numeric readouts (`tabular-nums`) and chapter indices (`01` to `06`).
- **Surface Discipline, Shadows, & Radii**:
  - Glassmorphism (`backdrop-filter: blur(14px)`) is strictly capped at two chrome surfaces: the sticky `.site-header` and the floating `.telemetry-dock`.
  - Chapter cards (`.chapter-card`) sit cleanly as crisp solid `var(--bg-panel)` surfaces with `1px solid var(--border-subtle)`, subtle elevation shadow, and zero nested blur inside sub-panels (`.instrument-panel`, `.lab-diagram-box`, `.duplexer-node`, `.receiver-instrument`, `.architecture-details`).
  - Controlled hardware radii (`6px` to `12px`) avoid uniform pill buttons across controls.
- **Theme Switching & Anti-FOUC**:
  - Defaults to device `prefers-color-scheme` (`<meta name="color-scheme" content="light dark">`), applies CSS `light-dark()` with explicit fallback selectors, and provides a persistent header Light/Dark toggle (`D` shortcut) that reverts to system tracking when toggled back to the OS preference.
- **Copywriting & Iconography Discipline**:
  - Zero em dashes anywhere in UI copy or documentation.
  - Zero emojis in interactive UI; all header and status indicators use custom stroke-consistent inline SVG icons with accessible labels.
