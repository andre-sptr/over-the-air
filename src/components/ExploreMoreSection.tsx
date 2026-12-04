import { DisclosureBox } from './DisclosureBox';
import { ArrowUpRightIcon } from './Icons';

interface ExploreMoreSectionProps {
  onNavigateChapter: (chapterId: string) => void;
}

export function ExploreMoreSection({
  onNavigateChapter,
}: ExploreMoreSectionProps) {
  return (
    <section className="explore-more" aria-labelledby="closing-heading">
      <h2 id="closing-heading" className="chapter-heading">
        Thank you!
      </h2>

      <div className="essay-prose">
        <p>
          That is how a pocket handheld radio carries human speech across miles
          of ridges: locking a quartz-stabilized carrier, encoding audio as rapid
          FM frequency swings, launching a horizontal doughnut field off a
          resonant whip, clearing the first Fresnel zone, and relaying through
          six tuned copper cavities atop a mountain.
        </p>
        <p>
          Want to model real SRTM terrain elevation profiles or inspect 3D
          radiation lobes up close? Continue with the companion RF tools below,
          or{' '}
          <a
            href="#key-up"
            className="inline-essay-link"
            onClick={(event) => {
              event.preventDefault();
              onNavigateChapter('key-up');
            }}
          >
            jump back to Chapter 01
          </a>
          .
        </p>
      </div>

      <DisclosureBox question="Engineering Notes & Stack">
        <ul className="architecture-list">
          <li>
            Procedural React Three Fiber inline stages using transparent
            alpha-blended WebGL canvases, custom GLSL dipole radiation shells,
            GPU-deformed hillshaded terrain contours, and live OLED
            CanvasTexture readouts with zero external 3D asset fetches.
          </li>
          <li>
            Real ITU-R P.526 single knife-edge diffraction, Free-Space Path
            Loss, 1st Fresnel zone clearance, IARU Region 1 S-meter calibration,
            and direct simplex vs. repeater link budget comparisons.
          </li>
          <li>
            Opt-in procedural Web Audio API synthesizer generating mechanical
            PTT clicks, squelch tails, roger tones, and fade-margin-aware FM
            monitoring.
          </li>
          <li>
            Dark-first Precision RF Lab theme with optional Daylight Blueprint
            Light mode (<kbd className="kbd-key">D</kbd>), keyboard navigation (
            <kbd className="kbd-key">1</kbd> to{' '}
            <kbd className="kbd-key">6</kbd>,{' '}
            <kbd className="kbd-key">T</kbd>,{' '}
            <kbd className="kbd-key">M</kbd>,{' '}
            <kbd className="kbd-key">P</kbd>,{' '}
            <kbd className="kbd-key">D</kbd>), and 2D SVG fallbacks for every
            figure.
          </li>
        </ul>
      </DisclosureBox>

      <div className="explore-divider">
        <span>MORE RF EXPLORATIONS</span>
      </div>

      <div className="explore-cards-grid">
        <a
          href="https://rf.andresptr.site/"
          target="_blank"
          rel="noopener noreferrer"
          className="explore-card"
        >
          <div className="explore-card-top">
            <span className="explore-card-tag mono-num">
              TERRAIN &amp; LINKS
            </span>
            <ArrowUpRightIcon className="explore-card-arrow" />
          </div>
          <h3>LinkSight RF Planner</h3>
          <p>
            Calculate real-world line-of-sight profiles, SRTM terrain
            diffraction, and multi-hop repeater coverage on interactive maps.
          </p>
        </a>

        <a
          href="https://antenna.andresptr.site/"
          target="_blank"
          rel="noopener noreferrer"
          className="explore-card"
        >
          <div className="explore-card-top">
            <span className="explore-card-tag mono-num">3D RADIATION LAB</span>
            <ArrowUpRightIcon className="explore-card-arrow" />
          </div>
          <h3>AntennaLab 3D</h3>
          <p>
            Explore interactive 3D far-field radiation patterns, dipole
            impedance, and multi-element array steering in real time.
          </p>
        </a>
      </div>
    </section>
  );
}
