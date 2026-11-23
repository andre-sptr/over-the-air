export type ChapterLayoutAlign = 'hero' | 'left' | 'right' | 'bottom-wide';

export interface StoryChapter {
  id: string;
  indexLabel: string;
  navLabel: string;
  kicker: string;
  title: string;
  paragraphs: string[];
  engineeringNote: string;
  layoutAlign: ChapterLayoutAlign;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: 'key-up',
    indexLabel: '01',
    navLabel: 'Key-Up',
    kicker: 'Chapter 01: Push-to-Talk Activation',
    title: 'From Key-Up to Distant Voice',
    paragraphs: [
      'A radio call begins the moment a thumb presses the side Push-to-Talk switch. Inside the handheld chassis, a solid-state RF switch disconnects the speaker path, biases the power amplifier, and opens the microphone preamplifier.',
      'Before any syllable leaves the case, a phase-locked synthesizer stabilizes on the selected carrier frequency so adjacent channels stay clear.',
    ],
    engineeringNote:
      'Press Release PTT or Key Up Radio to switch transmitter state, or pick a band below to watch the LCD and quarter-wave whip respond.',
    layoutAlign: 'hero',
    cameraPos: [-11.8, 2.25, 4.9],
    cameraTarget: [-9.85, 1.28, 0],
  },
  {
    id: 'modulation',
    indexLabel: '02',
    navLabel: 'Modulation',
    kicker: 'Chapter 02: Baseband onto Carrier',
    title: 'Riding the Carrier Wave',
    paragraphs: [
      'Human speech occupies 300 Hz to 3,000 Hz, far too low in frequency to radiate efficiently from a pocket whip. The baseband signal drives a voltage-controlled oscillator that shifts the RF carrier back and forth in step with voice amplitude.',
      'In FM voice radio, carrier amplitude stays constant while instantaneous frequency density encodes every consonant against background noise.',
    ],
    engineeringNote:
      'Compare the two ribbons: slow cyan speech waves compress and stretch the faster amber RF carrier below them.',
    layoutAlign: 'left',
    cameraPos: [-5.8, 2.85, 6.2],
    cameraTarget: [-6.8, 2.45, 0],
  },
  {
    id: 'radiation',
    indexLabel: '03',
    navLabel: 'Radiation',
    kicker: 'Chapter 03: Antenna Coupling',
    title: 'Leaving the Wire',
    paragraphs: [
      'A 50-ohm matching network guides amplified RF currents from the board into the vertical quarter-wave whip. Standing current peaks near the feedpoint base while voltage peaks at the tip, launching coupled electric and magnetic fields.',
      'Energy radiates strongest toward the horizon in a flattened torus, leaving a quiet radiation null directly above the tip.',
    ],
    engineeringNote:
      'Switch between 146 MHz, 433 MHz, and 2.4 GHz to compare physical whip length against wavelength.',
    layoutAlign: 'right',
    cameraPos: [-8.4, 4.35, 7.2],
    cameraTarget: [-7.7, 2.55, 0],
  },
  {
    id: 'propagation',
    indexLabel: '04',
    navLabel: 'Propagation',
    kicker: 'Chapter 04: Terrain and Clearance',
    title: 'Line of Sight and the Fresnel Zone',
    paragraphs: [
      'Radio waves do not travel along an infinitely thin geometric ray. Most forward energy occupies an elongated ellipsoid volume around the direct path called the first Fresnel zone.',
      'When a terrain ridge intrudes into more than forty percent of that radius, knife-edge diffraction scatters energy and drops the received signal well below free-space predictions.',
    ],
    engineeringNote:
      'Adjust span distance and central ridge height below to inspect ITU-R P.526 diffraction loss in both 2D and 3D.',
    layoutAlign: 'bottom-wide',
    cameraPos: [-2.8, 4.1, 18.5],
    cameraTarget: [-2.2, -0.7, 0],
  },
  {
    id: 'repeater',
    indexLabel: '05',
    navLabel: 'Repeater',
    kicker: 'Chapter 05: Hilltop Relay',
    title: 'The Hilltop Repeater',
    paragraphs: [
      'Handheld radios separated by a steep mountain rely on an elevated repeater perched on the summit. Inside the weatherproof shelter, tuned cavity filters in a duplexer isolate weak incoming uplink signals from strong outgoing transmissions on the same mast.',
      'Elevating the shared collinear antenna above valley clutter allows a 5-watt handheld to reach listeners across the far ridge.',
    ],
    engineeringNote:
      'Notice the six copper cavity resonators routing the amber uplink onto the offset cyan downlink.',
    layoutAlign: 'left',
    cameraPos: [0.6, 4.4, 8.6],
    cameraTarget: [-1.15, 3.85, 0],
  },
  {
    id: 'reception',
    indexLabel: '06',
    navLabel: 'Reception',
    kicker: 'Chapter 06: Demodulation',
    title: 'Back to Voice',
    paragraphs: [
      'Down in the distant valley, microvolts of induced RF energy enter the receiving whip, pass tight bandpass filtering, and open the squelch gate once signal power clears the -120 dBm threshold.',
      'A frequency discriminator converts carrier deviations back into audio voltage, driving the front speaker grille.',
    ],
    engineeringNote:
      'Ready to model SRTM elevation profiles and multi-hop links on real maps? Open LinkSight RF below.',
    layoutAlign: 'right',
    cameraPos: [12.4, 2.35, 5.4],
    cameraTarget: [11.2, 1.35, 0],
  },
] as const;
