export interface ScienceArea {
  slug: string;
  num: string;
  title: string;
  shortTitle: string;
  chips: string[];
  summary: string;
  intro: string;
  sections: {
    id: string;
    heading: string;
    body: string[];
    callout?: { label: string; text: string; linkLabel?: string; linkHref?: string };
  }[];
}

export const SCIENCE_AREAS: ScienceArea[] = [
  {
    slug: 'accelerating-dynamic-data-collection',
    num: '01',
    title: 'Accelerating Dynamic Data Collection',
    shortTitle: 'Data Collection',
    chips: ['Diffuse Scattering', 'CryoEM', 'Data Collection'],
    summary:
      'Capturing correlated atomic motions directly inside room-temperature X-ray diffuse scattering and cryo-electron microscopy experiments.',
    intro:
      'Conventional crystallography averages out protein motion into a single static model. Prism develops experimental protocols and hardware workflows that preserve and measure dynamic signals across physiological conditions.',
    sections: [
      {
        id: 'overview',
        heading: 'Overview',
        body: [
          'Experimental data are the foundation of predictive biology. To model how proteins transition between functional states, we need primary measurements that retain correlated motion rather than discarding it as background noise.',
          'Our data collection efforts span room-temperature X-ray diffuse scattering and single-particle CryoEM, unified by standardized open metadata and reproducible acquisition pipelines.',
        ],
      },
      {
        id: 'diffuse-scattering',
        heading: 'Diffuse Scattering',
        body: [
          'Bragg peaks reveal the average crystal lattice, while the continuous diffuse signal between peaks encodes how neighboring atoms move together. Historically treated as background, diffuse scattering provides direct experimental constraints on collective protein dynamics.',
        ],
        callout: {
          label: 'WHAT IS DIFFUSE SCATTERING?',
          text: 'Diffuse scattering is the weak, continuous X-ray signal lying between sharp Bragg reflections. It directly measures correlated atomic displacements across the crystal and within individual protein molecules.',
        },
      },
      {
        id: 'cryoem',
        heading: 'CryoEM',
        body: [
          'Single-particle cryo-electron microscopy freezes individual molecules directly from solution, capturing continuous conformational heterogeneity without crystal packing constraints. By pairing rapid vitrification with high-throughput classification, we resolve rare functional states.',
        ],
        callout: {
          label: 'WHAT IS CRYO-ELECTRON MICROSCOPY?',
          text: 'CryoEM images flash-frozen macromolecular complexes in vitreous ice using electron beams, reconstructing 3D density maps across continuous structural landscapes.',
        },
      },
      {
        id: 'throughput',
        heading: 'Increasing Throughput and Target Range',
        body: [
          'Scaling dynamic structural biology requires moving beyond a handful of model enzymes. Prism builds automated beamline workflows, open processing stacks, and shared public benchmarks to expand across diverse therapeutic targets.',
        ],
        callout: {
          label: 'SCIENCE IN THE OPEN',
          text: 'Follow real-time experimental notes, datasets, and benchmarks from the DiffUSE collaboration directly in the open logbook.',
          linkLabel: 'Visit DiffUSE Logbook',
          linkHref: 'https://diffuse.science/',
        },
      },
    ],
  },
  {
    slug: 'modeling-data-heterogeneity',
    num: '02',
    title: 'Modeling Data Heterogeneity',
    shortTitle: 'Modeling',
    chips: ['Modeling', 'Ensembles', 'Bayesian Methods'],
    summary:
      'Building generative and physics-informed models that extract calibrated conformational ensembles from noisy, heterogeneous structural data.',
    intro:
      'When multiple states coexist in the same sample, fitting a single coordinate set creates artifacts. Prism develops multiconformer refinement, lattice vibration modeling, and generative ensemble methods.',
    sections: [
      {
        id: 'overview',
        heading: 'Overview',
        body: [
          'Structural heterogeneity is not an error term—it is the physical manifestation of protein function. Our modeling stack separates crystal lattice vibrations from internal molecular motions.',
        ],
      },
      {
        id: 'multiconformer',
        heading: 'Multiconformer Refinement at Scale',
        body: [
          'Tools like qFit recover alternative side-chain and backbone conformations hidden inside existing Protein Data Bank electron density maps, unlocking decades of archived experiments.',
        ],
      },
      {
        id: 'goodvibes',
        heading: 'Separating Lattice & Internal Motion',
        body: [
          'GOODVIBES models harmonic lattice vibrations directly, preventing external crystal breathing from confounding internal allosteric and catalytic motion signals.',
        ],
      },
    ],
  },
  {
    slug: 'public-archive',
    num: '03',
    title: 'Open Infrastructure & Public Archive',
    shortTitle: 'Infrastructure',
    chips: ['Infrastructure', 'Encoding', 'FAIR Data'],
    summary:
      'Defining canonical file formats, visualization viewers, and cloud-native reproducibility stacks so dynamic ensembles become first-class public citizens.',
    intro:
      'A scientific breakthrough only compounds when others can inspect, reproduce, and build on it. Prism builds open schemas, browsers like BANDICOOT and mmCIF Browser, and reproducible compute environments.',
    sections: [
      {
        id: 'overview',
        heading: 'Overview',
        body: [
          'Progress is lost at the interfaces between instruments, refinement software, and machine learning pipelines. Prism invests directly in interoperable encoding standards and open archival repositories.',
        ],
      },
      {
        id: 'encoding',
        heading: 'Encoding Conformational Ensembles',
        body: [
          'We design compact, lossless schemas extending mmCIF to represent multi-state weights, uncertainty bounds, and experimental provenance across both X-ray and CryoEM.',
        ],
      },
      {
        id: 'visualization',
        heading: 'Visualization & Reproducibility',
        body: [
          'BANDICOOT brings interactive ensemble visualization directly into researcher workflows, paired with containerized reproducibility stacks that eliminate environment drift.',
        ],
      },
    ],
  },
  {
    slug: 'connecting-ensembles-to-function',
    num: '04',
    title: 'Connecting Ensembles to Function',
    shortTitle: 'Biological Impact',
    chips: ['Biology', 'Therapeutics', 'Engineering'],
    summary:
      'Translating measurable protein motion into actionable predictions for drug selectivity, disease variant interpretation, and enzyme engineering.',
    intro:
      'Seeing motion is only the beginning. By linking conformational shifts directly to catalytic turnover, allosteric coupling, and mutation effects, Prism opens a new era of predictive biology.',
    sections: [
      {
        id: 'overview',
        heading: 'Overview',
        body: [
          'Many clinically important mutations alter protein dynamics without changing the static folded backbone. Mapping ensembles directly to phenotype resolves blind spots in current AI models.',
        ],
      },
      {
        id: 'therapeutics',
        heading: 'Precision Drug Design',
        body: [
          'Targeting transient functional pockets improves selectivity between closely related protein families and unlocks allosteric modulation beyond active-site binding.',
        ],
      },
      {
        id: 'engineering',
        heading: 'Engineering Responsive Biology',
        body: [
          'With dynamics as a design objective, researchers can build biosensors, molecular logic switches, and enzymes whose conformational transitions are engineered from first principles.',
        ],
      },
    ],
  },
];
