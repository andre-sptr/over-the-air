export interface ChapterDeepDive {
  question: string;
  paragraphs: string[];
}

export interface StoryChapter {
  id: string;
  indexLabel: string;
  navLabel: string;
  shortSummary: string;
  title: string;
  tldr: string;
  paragraphs: string[];
  bridgeParagraph: string;
  deepDive?: ChapterDeepDive;
}

export const ESSAY_OPENING = {
  title: 'How Does a Handheld Radio Reach Across a Mountain?',
  subtitle:
    'From a thumb pressing Push-to-Talk, through radio waves and mountain ridges, to a hilltop repeater bringing voice home.',
  bylineName: 'Andre Saputra',
  bylineMeta: 'Interactive RF Walkthrough · 7 live simulations',
  roadmapLead:
    'Part of Over the Air, an interactive 3D guide tracing how everyday two-way radios (HTs) turn speech into electromagnetic waves and cross terrain that blocks direct signals.',
  roadmapMeta: [
    '6 interactive chapters',
    'Procedural 3D + 2D scopes',
    'ITU-R P.526 diffraction',
    'Optional Web Audio cues',
  ],
  introParagraphs: [
    'If you have ever keyed up a handheld walkie-talkie on a hike, in a busy city, or on an engineering site, you have probably wondered how a pocket-sized plastic box with a stubby rubber whip can throw a human voice miles across hills and valleys with zero cell towers or internet routing.',
    'The secret is a quiet chain of physics and clever radio plumbing. Every call begins with electromagnetic waves traveling at the speed of light, shapes itself onto a resonant antenna, bends around terrain obstacles, and often leans on a tall repeater perched on the highest summit nearby.',
  ],
  rulerSectionTitle: 'The speed of a call',
  rulerParagraphs: [
    'Every radio transmission races outward at the speed of light. Across a 10 kilometer valley between a hiker and a hilltop tower, a radio pulse finishes the entire trip in roughly 33 microseconds: faster than a camera shutter click, and more than ten thousand times faster than a blink.',
  ],
  rulerBridge:
    'Travel time is almost instant. The real challenge is getting a fragile voice signal out of a handheld radio and past the terrain in the first place.',
} as const;

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: 'key-up',
    indexLabel: '01',
    navLabel: 'Key-Up',
    shortSummary: 'Push-to-Talk, half-duplex switching, and PLL carrier lock',
    title: 'The Push-to-Talk switch',
    tldr: 'A handheld radio shares one antenna for talking and listening. Pressing Push-to-Talk flips internal RF switches, locks a synthesizer onto your channel, and energizes the power amplifier.',
    paragraphs: [
      'Unlike a phone call where both sides speak and hear simultaneously, a classic handheld transceiver (HT) operates in half-duplex. One antenna, one chassis, and one precious frequency channel take turns between listening and transmitting.',
      'The instant your thumb presses the side Push-to-Talk (PTT) switch, a solid-state RF switch disconnects the sensitive receiver front end, biases the power amplifier up to 0.5 W or 5 W, and opens the microphone preamp. Before a single syllable leaves the case, a phase-locked loop (PLL) synthesizer stabilizes on the exact carrier frequency so neighboring channels stay clean.',
    ],
    bridgeParagraph:
      'Now the radio has a crisp, steady RF carrier locked on channel. Next, it needs a way to carve your voice onto that invisible wave.',
  },
  {
    id: 'modulation',
    indexLabel: '02',
    navLabel: 'Modulation',
    shortSummary: 'Encoding 300 to 3,000 Hz voice onto an FM carrier wave',
    title: 'Riding the carrier wave',
    tldr: 'Human voice sits way too low in frequency to leave a pocket antenna. Frequency Modulation (FM) keeps signal amplitude steady while squeezing and stretching the carrier wave in step with your speech.',
    paragraphs: [
      'Human speech occupies roughly 300 Hz to 3,000 Hz. Attempting to radiate a 1 kHz wave directly would require an antenna dozens of kilometers tall. Instead, the radio generates a much faster VHF or UHF carrier wave (hundreds of millions of cycles per second) and uses it as a high-speed vehicle for your voice.',
      'In FM voice radio, the height (amplitude) of the carrier stays rock solid at full power. A voltage-controlled oscillator nudges the instantaneous frequency slightly higher on positive voice peaks and slightly lower on troughs, packing every consonant cleanly above static.',
    ],
    deepDive: {
      question: 'Why FM instead of AM for handheld radios?',
      paragraphs: [
        'Amplitude Modulation (AM) encodes audio by varying wave height, which means lightning, motor sparks, and fading terrain bumps directly distort the audio you hear. FM keeps amplitude constant and ignores most noise spikes through a limiter stage inside the receiver.',
        'At VHF and UHF frequencies (146 MHz and 433 MHz), there is plenty of spectrum room for +/-5 kHz narrowband FM deviation, giving crisp voice clarity even when walking past power lines or moving cars.',
      ],
    },
    bridgeParagraph:
      'Once your speech is encoded as rapid frequency swings, the amplified RF current travels up the coaxial feedline toward the whip antenna.',
  },
  {
    id: 'radiation',
    indexLabel: '03',
    navLabel: 'Antenna',
    shortSummary: 'Quarter-wave resonance and the horizontal radiation doughnut',
    title: 'Leaving the wire',
    tldr: 'A quarter-wave whip antenna turns alternating board current into coupled electric and magnetic fields. Energy radiates strongest toward the horizon in a flattened torus, leaving a quiet cone directly overhead.',
    paragraphs: [
      'A 50-ohm matching network guides amplified RF power out of the transceiver board into the vertical whip. When the whip measures one-quarter of the signal wavelength, standing current peaks right at the metal base while voltage peaks at the flexible tip, launching electromagnetic waves efficiently into free air.',
      'Higher frequencies pack tighter wavelengths, so a 2.4 GHz stub needs only 3.1 cm to resonate, whereas a 146 MHz VHF quarter-wave whip stretches over half a meter. Because the current oscillates vertically along the rod, energy launches outward toward the horizon rather than straight up.',
    ],
    deepDive: {
      question: 'Why is there a dead zone directly above the whip?',
      paragraphs: [
        'A vertical dipole or quarter-wave whip pushes electrons up and down along a single vertical axis. From straight overhead (the 90 degree zenith axis), that vertical oscillation appears foreshortened to zero, so no transverse electromagnetic field can detach along the wire axis.',
        'In practice, tilting a handheld radio sideways by 45 degrees points that radiation null straight toward a distant station on the horizon, dropping signal strength immediately. Holding the whip upright keeps the main lobe aimed across the landscape.',
      ],
    },
    bridgeParagraph:
      'Radiating cleanly into open air is only half the battle. Out in real valleys, hills and ridges soon step right into the beam.',
  },
  {
    id: 'propagation',
    indexLabel: '04',
    navLabel: 'Fresnel',
    shortSummary: 'First Fresnel zone clearance and ITU-R P.526 diffraction',
    title: 'The mountain in the way',
    tldr: 'Radio energy does not travel along a razor-thin laser line; it fills a football-shaped volume called the first Fresnel zone. When a ridge intrudes into that volume, diffraction steals signal strength fast.',
    paragraphs: [
      'Even if you can visually spot a distant mast over a hill, your radio link may still struggle. Most forward RF energy travels inside an elongated 3D ellipsoid surrounding the direct ray, known as the first Fresnel zone.',
      'Radio engineers aim to keep at least 60 percent of that first Fresnel radius clear of terrain, treetops, and rooftops. As soon as a central mountain spur rises into the ellipsoid, knife-edge diffraction scatters energy away from the receiver and drives path loss far above free-space predictions.',
    ],
    deepDive: {
      question: 'The math behind Fresnel zones and ITU-R P.526 diffraction',
      paragraphs: [
        'At a midpoint splitting a link into distances d1 and d2 (in kilometers) at frequency f (in GHz), the first Fresnel zone radius r1 in meters is r1 = 17.32 * sqrt((d1 * d2) / (f * (d1 + d2))). Lower VHF bands have much fatter Fresnel zones (over 71 m wide at 10 km) than 2.4 GHz microwave links (17.5 m).',
        'When an obstacle rises by height h relative to the direct ray, ITU-R P.526 computes the dimensionless Fresnel-Kirchhoff parameter v = h * sqrt(2 * (d1 + d2) / (lambda * d1 * d2)). Above v = -0.78, single knife-edge diffraction loss climbs rapidly past 6 dB at grazing incidence (v = 0) and beyond 20 dB deep in the shadow zone.',
      ],
    },
    bridgeParagraph:
      'When an entire mountain sits squarely between two valleys, no amount of extra handheld power can push a direct path through solid granite. Instead, operators aim upward toward a shared relay on the peak.',
  },
  {
    id: 'repeater',
    indexLabel: '05',
    navLabel: 'Repeater',
    shortSummary: 'Summit elevation, duplex split, and 6-cavity duplexer isolation',
    title: 'The hilltop repeater',
    tldr: 'A hilltop repeater listens on one frequency and simultaneously retransmits on a nearby offset frequency, using tuned copper cavity filters so a single mast never deafens itself.',
    paragraphs: [
      'Perched atop the highest ridge overlooking both valleys, a repeater gains clean line-of-sight where pocket radios at ground level cannot. Inside its weatherproof shelter, an automatic receiver picks up your weak 5 W uplink signal, cleans up the audio, and hands it straight to a high-gain transmitter feeding a tall collinear mast antenna.',
      'To prevent its own strong transmission from blinding its sensitive receiver milliseconds later, the repeater listens and talks on two different frequencies separated by a standard duplex split (-600 kHz on 2m VHF, +5.0 MHz on 70cm UHF).',
    ],
    deepDive: {
      question: 'How can one antenna listen and transmit at the same time?',
      paragraphs: [
        'Look at the six copper cylinders mounted on the repeater rack: that bank is a cavity duplexer. Each cylindrical resonator acts like an ultra-sharp acoustic tuning fork for radio waves, tuned precisely with a threaded plunger.',
        'Three cavities pass only the uplink receive frequency while rejecting the transmitter frequency by 70 to 90 dB; the other three route outgoing transmitter energy straight up the coaxial feedline while blocking it from leaking back into the receiver.',
      ],
    },
    bridgeParagraph:
      'From the summit mast, the clean re-broadcast sweeps effortlessly down into the far valley, straight toward a waiting listener.',
  },
  {
    id: 'reception',
    indexLabel: '06',
    navLabel: 'Link',
    shortSummary: 'Direct simplex vs. repeater relay, squelch gate, and S-meter',
    title: 'Back to voice: Simplex vs. Repeater',
    tldr: 'Direct handheld-to-handheld simplex slams into the mountain and leaves the far receiver silent. Routing over the hilltop repeater lifts received power well above the -120 dBm squelch threshold, opening clear audio.',
    paragraphs: [
      'Down in the eastern valley, microvolts of induced RF current enter the receiving whip, pass tight bandpass filters, and face a critical gatekeeper called squelch. Without a valid carrier clearing roughly -120 dBm, the squelch circuit keeps the speaker completely mute so you do not listen to endless static hiss.',
      'Once the repeater signal crosses that threshold, an FM discriminator turns instantaneous frequency swings back into voice voltage and drives the speaker grille. Compare both paths below to see why a single hilltop station multiplies handheld range across rugged terrain.',
    ],
    bridgeParagraph:
      'Every time an HT keys up cleanly across a mountain range, speed-of-light carrier lock, frequency modulation, quarter-wave resonance, Fresnel clearance, and duplex cavity filtering all worked together in less than a blink.',
  },
] as const;
