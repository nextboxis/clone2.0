export interface ResearchItem {
  slug: string;
  title: string;
  tags: string[];
  date: string;
  readingTime: string;
  type: 'Scholarly Work' | 'Blog' | 'Podcast' | 'Manuscript Review' | 'Code';
  summary: string;
  authorSlug: string;
  authorName: string;
  authorRole: string;
  doi?: string;
  externalUrl?: string;
  featured?: boolean;
  body: string[];
}

export const RESEARCH_ITEMS: ResearchItem[] = [
  {
    slug: 'qfit-at-scale',
    title: 'Recovering Conformational Heterogeneity from the Protein Data Bank at Scale',
    tags: ['MODELING'],
    date: '08.10.26',
    readingTime: '14 MIN READ',
    type: 'Scholarly Work',
    summary:
      'Systematic multiconformer modeling across tens of thousands of deposited crystal structures reveals pervasive hidden motion in the Protein Data Bank.',
    authorSlug: 'stephanie-wankowicz',
    authorName: 'Stephanie Wankowicz',
    authorRole: 'Principal Investigator, Prism',
    doi: '10.82153/pff0-ck46',
    externalUrl: 'https://thestacks.org/publications/qfit-at-scale',
    featured: true,
    body: [
      'Over five decades of structural biology have produced more than 200,000 macromolecular models in the Protein Data Bank. Yet the overwhelming majority represent each protein as a single static snapshot.',
      'By executing automated multiconformer refinement across the archive with standardized validation gates, we recover widespread alternative backbone and side-chain conformations that correlate directly with experimental temperature, ligand occupancy, and evolutionary coupling.',
      'All resulting models, diagnostics, and reproducible workflows are released openly so machine learning researchers can train directly on calibrated conformational heterogeneity.',
    ],
  },
  {
    slug: 'bandicoot-prism-blog-2',
    title: 'Displaying Conformational Heterogeneity in BANDICOOT',
    tags: ['ENCODING'],
    date: '08.07.26',
    readingTime: '9 MIN READ',
    type: 'Blog',
    summary:
      'How we designed fast, interactive ensemble visualization primitives that make multi-state weights and local flexibility immediately legible.',
    authorSlug: 'taylor-womack',
    authorName: 'Taylor Womack',
    authorRole: 'Research Software Engineer',
    featured: true,
    body: [
      'Visualizing a single protein fold is a solved problem. Visualizing an ensemble of twenty weighted states alongside experimental density remains unexpectedly difficult.',
      'BANDICOOT introduces state-aware coloring, difference-density overlays, and uncertainty-weighted ribbons that run directly in modern desktop and Linux environments.',
    ],
  },
  {
    slug: 'goodvibes',
    title: 'Modeling the contribution of harmonic lattice vibrations to the diffuse signal with GOODVIBES',
    tags: ['MODELING'],
    date: '08.21.26',
    readingTime: '11 MIN READ',
    type: 'Code',
    summary:
      'Separating collective crystal lattice motion from internal intramolecular dynamics to isolate clean biological signals in diffuse X-ray scattering.',
    authorSlug: 'steve-meisburger',
    authorName: 'Steve Meisburger',
    authorRole: 'Staff Scientist, Diffuse Scattering',
    featured: true,
    body: [
      'Diffuse X-ray scattering contains rich information about correlated motions, but crystal-wide harmonic vibrations often dominate the low-resolution signal.',
      'GOODVIBES fits an efficient physical lattice model directly against measured 3D reciprocal-space maps, revealing cleaner residual patterns linked to functional protein dynamics.',
    ],
  },
  {
    slug: 'year-one-of-diffuse',
    title: 'A Year (plus) of DiffUSE',
    tags: ['DATA COLLECTION', 'MODELING', 'BIOLOGY', 'INFRASTRUCTURE'],
    date: '09.01.26',
    readingTime: '17 MIN READ',
    type: 'Blog',
    summary:
      'Reflections, milestones, open datasets, and hard-won lessons from building an open-science consortium to measure protein motion in real time.',
    authorSlug: 'stephanie-wankowicz',
    authorName: 'Stephanie Wankowicz',
    authorRole: 'Principal Investigator, Prism',
    featured: true,
    body: [
      'When we launched DiffUSE, we made a bet that sharing messy intermediate data, processing scripts, and honest negative results would accelerate dynamic structural biology faster than closed pre-publication cycles.',
      'Over the past year, teams across our Diffuse Scattering and CryoEM nodes converged on shared calibration standards, automated pipelines, and open archival infrastructure.',
      'This retrospective highlights what worked, where progress stalled at software interfaces, and the roadmap guiding our next phase of high-throughput ensemble collection.',
    ],
  },
  {
    slug: 'mindful-of-the-md-model',
    title: 'Mindful of the MD Model: Benchmarking Dynamics Against Experiment',
    tags: ['MODELING', 'BIOLOGY'],
    date: '07.28.26',
    readingTime: '12 MIN READ',
    type: 'Manuscript Review',
    summary:
      'Evaluating where molecular dynamics force fields agree with experimental diffuse scattering and where systematic biases remain.',
    authorSlug: 'james-fraser',
    authorName: 'James Fraser',
    authorRole: 'Collaborating Investigator',
    body: [
      'Molecular dynamics simulations provide unmatched temporal resolution, yet comparing simulated trajectories directly to raw experimental scattering remains essential to prevent drift.',
      'Here we outline concrete validation checks for loop flexibility, solvent shell ordering, and correlated domain motions.',
    ],
  },
  {
    slug: 'mdx2',
    title: 'mdx2: Reproducible Processing for 3D X-Ray Diffuse Scattering Maps',
    tags: ['INFRASTRUCTURE', 'DATA COLLECTION'],
    date: '07.14.26',
    readingTime: '8 MIN READ',
    type: 'Code',
    summary:
      'Streamlining detector calibration, background subtraction, and symmetry averaging into a transparent, versioned command-line pipeline.',
    authorSlug: 'steve-meisburger',
    authorName: 'Steve Meisburger',
    authorRole: 'Staff Scientist, Diffuse Scattering',
    body: [
      'mdx2 consolidates years of diffuse scattering reduction expertise into modular, testable Python components with complete provenance tracking.',
    ],
  },
  {
    slug: 'reproducibility-stack',
    title: 'Building a Zero-Drift Reproducibility Stack for Structural Biology',
    tags: ['INFRASTRUCTURE'],
    date: '06.29.26',
    readingTime: '10 MIN READ',
    type: 'Blog',
    summary:
      'Declarative environments, content-addressed datasets, and automated benchmark runners that turn one-off scripts into durable scientific infrastructure.',
    authorSlug: 'taylor-womack',
    authorName: 'Taylor Womack',
    authorRole: 'Research Software Engineer',
    body: [
      'Scientific results degrade quickly when hidden behind brittle local installations. Our reproducibility stack guarantees every figure and benchmark can be regenerated cleanly from versioned inputs.',
    ],
  },
  {
    slug: 'mmcif-browser',
    title: 'Exploring Complex Ensembles with the mmCIF Browser',
    tags: ['ENCODING', 'INFRASTRUCTURE'],
    date: '06.12.26',
    readingTime: '6 MIN READ',
    type: 'Code',
    summary:
      'A fast web-native inspector for validating schema extensions, multi-model metadata, and experimental restraint tables.',
    authorSlug: 'artem-kushner',
    authorName: 'Artem Kushner',
    authorRole: 'Software Engineer',
    body: [
      'Inspecting multi-gigabyte structural metadata files should not require custom parsing scripts for every check. The mmCIF Browser provides instant search, cross-referencing, and validation.',
    ],
  },
  {
    slug: 'ttpd-introducing-prism',
    title: 'Introducing Prism: Revealing the Dynamics of Life',
    tags: ['BIOLOGY', 'MODELING'],
    date: '05.04.26',
    readingTime: '22 MIN READ',
    type: 'Podcast',
    summary:
      'A founding conversation on why structural biology must rebuild its full stack around protein motion and open infrastructure.',
    authorSlug: 'seemay-chou',
    authorName: 'Seemay Chou',
    authorRole: 'Astera Institute Leadership',
    body: [
      'Static structures transformed biology—but predicting whether a mutation breaks an enzyme or how an allosteric drug behaves requires measuring motion directly.',
    ],
  },
];

export const ALL_TAGS = Array.from(new Set(RESEARCH_ITEMS.flatMap((item) => item.tags))).sort();
export const ALL_TYPES = Array.from(new Set(RESEARCH_ITEMS.map((item) => item.type))).sort();
