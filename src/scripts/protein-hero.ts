import { prefersReducedMotion } from '../lib/motion';

// Exact Lysozyme 8DYZ engine configuration extracted from prismscience.org
const ENGINE_OPTIONS = {
  respectReducedMotion: false,
  centerY: 0,
  ribbon: 'haze',
  helixStyle: 'spring',
  lobeAmp: 0.06,
  morph: 0.15,
  breath: 0.05,
  sway: 0.3,
  noise: [0.03, 0.012, 0.003],
  pointSize: 1,
  pointAlpha: 0,
  violetShare: 0,
  violetSize: 2.05,
  dotsFollowScale: 1,
  dustAlpha: 0,
  frontThin: 0.88,
  hullMode: 'atoms',
  hullAtomRadius: 4.2,
  hullPad: 0.02,
  hullSoft: 20,
  surfaceProbe: 1.4,
  surfaceSigma: 1,
  surfaceRadius: 1.7,
  surfaceSmooth: 1,
  shellStyle: 'matte',
  shellCavity: 2,
  shellOpacity: 1,
  wakeSurf: 0.01,
  wakeRibbon: 1,
  wakeTilt: 0.1,
  wakeDecay: 0.9,
  revealRibbon: 0.75,
  revealSkin: 0.12,
  revealSize: 0.05,
  glowStrength: 0.75,
  glowSize: 0.4,
  glowSoft: 1.8,
  backdrop: 'ours',
  prism: { couple: 1, blur: 0.85, fade: [0.9, -0.2], hazeLight: '#6c27f8' },
  groundAngle: 50,
  groundSpotX: 0.72,
  groundSpotY: 0.55,
  groundSpotSize: 0.5,
  palette: {
    bgTop: '#fdfbff',
    bgMid: '#ede6fa',
    bgBottom: '#d9cff9',
    bgWarm: '#fff3ea',
    glow: '#fffbfa',
    violet: '#7428ff',
    bgLight: '#fefbfc',
    shell: '#dcd1fd',
    shellRim: '#ddd7e2',
    shellShadow: '#a086ff',
  },
};

const PRISM_CONFIG = {
  hazeNear: 0.2,
  hazeFar: 0.1,
  hazeEdge: 0.28,
  hazeDepth: 0.32,
  shadow: '#6000db',
  mid: '#044ce1',
  deep: '#4c00fc',
  deepAmt: 0.85,
};

const OPEN_SPOT = { spot: 0.5, x: 0.5, y: 0.8, size: 0.65, drift: 0.05 };
const READ_SPOT = { spot: 0.7, x: 0.72, y: 0.55, size: 0.5 };
const TURN_AXIS = [0.45, 1, 0.25];
const TRAVEL_SCREENS = 2.5;
const SETTLE_AT = 0.55;
const FADE_OUT = 0.35;
const READ_AT = 0.45;
const TAU = 0.2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const norm = (v: number, s: number, span: number) => Math.min(1, Math.max(0, (v - s) / span));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeOutQuad = (t: number) => 1 - (1 - t) ** 2;
const easeInQuad = (t: number) => t * t;

interface RectPose { x: number; y: number; size: number }
interface HeroInstance {
  set: (k: string, v: unknown) => void;
  setPrism: (k: string, v: unknown) => void;
  setPose: (x: number, y: number, size: number) => void;
  setTurn: (rad: number, axis: number[]) => void;
  setTurnRate: (rate: number) => void;
  setManual: (manual: boolean) => void;
  fit: () => void;
  destroy: () => void;
}

class ProteinHeroElement extends HTMLElement {
  private track: HTMLElement | null = null;
  private opening: HTMLElement | null = null;
  private stage: HTMLElement | null = null;
  private slot: HTMLElement | null = null;
  private mountEl: HTMLElement | null = null;
  private titleEl: HTMLElement | null = null;
  private markEl: HTMLElement | null = null;
  private progressEl: HTMLElement | null = null;
  private captionEl: HTMLElement | null = null;
  private readingEl: (HTMLElement & { progress?: number }) | null = null;

  private hero: HeroInstance | null = null;
  private ro: ResizeObserver | null = null;
  private reduced = false;
  private openPose: RectPose = { x: 0, y: 0, size: 0 };
  private readPose: RectPose = { x: 0, y: 0, size: 0 };
  private targetState = { x: 0, y: 0, size: 0, turn: 0, slide: 0 };
  private curState: { x: number; y: number; size: number; turn: number; slide: number } | null = null;

  connectedCallback() {
    this.track = this.querySelector('[data-protein-track]');
    this.opening = this.querySelector('[data-protein-opening]');
    this.stage = this.querySelector('[data-protein-stage]');
    this.slot = this.querySelector('[data-protein-slot]');
    this.mountEl = this.querySelector('[data-protein-mount]');
    this.titleEl = this.querySelector('[data-protein-title]');
    this.markEl = this.querySelector('[data-protein-mark]');
    this.progressEl = this.querySelector('[data-protein-progress]');
    this.captionEl = this.querySelector('[data-protein-caption]');
    this.readingEl = this.querySelector('reading-text');

    if (!this.track || !this.opening || !this.stage || !this.slot || !this.mountEl) return;
    this.reduced = prefersReducedMotion();

    this.dataset.proteinArmed = '';
    this.track.style.setProperty('--protein-travel', `${Math.round(TRAVEL_SCREENS * 100)}svh`);
    if (this.readingEl) this.readingEl.style.opacity = this.reduced ? '1' : '0';
    if (this.captionEl) this.captionEl.style.opacity = this.reduced ? '1' : '0';
    if (this.markEl) this.markEl.style.opacity = '0';
    window.addEventListener('scroll', this.onScroll, { passive: true });

    this.measure();
    this.onScroll();
    this.ro = new ResizeObserver(() => {
      this.measure();
      this.onScroll();
      this.hero?.fit();
    });
    this.ro.observe(this.opening);

    void this.bootEngine();
  }

  disconnectedCallback() {
    window.removeEventListener('scroll', this.onScroll);
    this.ro?.disconnect();
    this.hero?.destroy();
    this.hero = null;
  }

  private async bootEngine() {
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    const lite = this.reduced || !isDesktop;
    const opts = {
      ...ENGINE_OPTIONS,
      drag: !this.reduced,
      wake: !this.reduced,
      bloomStrength: lite ? 0 : 0.3,
      surfaceRes: lite ? 96 : 128,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    };

    try {
      const prepareUrl = '/assets/3d/protein-hero-prepare.mg6BF33V.js';
      const buildUrl = '/assets/3d/protein-hero.build_mxj8f6iv.js';
      const prepareMod = await import(/* @vite-ignore */ prepareUrl);
      prepareMod.prepareSurface(opts);

      const buildMod = await import(/* @vite-ignore */ buildUrl);
      if (!this.isConnected || !this.mountEl || this.hero) return;

      const hero: HeroInstance | null = buildMod.createParticleHero(this.mountEl, {
        ...opts,
        onFrame: (dt: number) => this.stepHero(dt),
        onReady: () => {
          this.dataset.proteinReady = '';
        },
        onContextLost: () => {
          this.dataset.proteinFallback = '';
        },
        onContextRestored: () => {
          delete this.dataset.proteinFallback;
        },
      });

      if (!hero) {
        this.dataset.proteinFallback = '';
        return;
      }

      for (const [k, v] of Object.entries(PRISM_CONFIG)) {
        hero.setPrism(k, v);
      }
      if (this.reduced) hero.setManual(true);
      this.hero = hero;
      this.curState = { ...this.targetState };
      this.applyHeroPose(this.curState);
      this.dataset.proteinReady = '';
    } catch {
      this.dataset.proteinFallback = '';
    }
  }

  private measure() {
    if (!this.stage || !this.slot) return;
    const openRect = this.stage.getBoundingClientRect();
    const openingBox = this.opening!.getBoundingClientRect();
    this.openPose = {
      x: openRect.left - openingBox.left + openRect.width / 2,
      y: openRect.top - openingBox.top + openRect.height / 2,
      size: openRect.width,
    };

    if (window.matchMedia('(min-width: 1024px)').matches) {
      this.readPose = {
        x: window.innerWidth * 0.28,
        y: window.innerHeight * 0.5,
        size: window.innerHeight * 0.64,
      };
    } else {
      const slotRect = this.slot.getBoundingClientRect();
      this.readPose = {
        x: slotRect.width > 0 ? slotRect.left + slotRect.width / 2 : window.innerWidth * 0.5,
        y: window.innerHeight * 0.28,
        size: Math.min(window.innerWidth * 0.72, window.innerHeight * 0.44) * 1.3,
      };
    }
  }

  private onScroll = () => {
    if (!this.track) return;
    const rect = this.track.getBoundingClientRect();
    const travel = rect.height - window.innerHeight;
    const o = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
    const s = easeOutCubic(Math.min(1, o / SETTLE_AT));

    this.targetState = {
      x: lerp(this.openPose.x, this.readPose.x, s),
      y: lerp(this.openPose.y, this.readPose.y, s),
      size: lerp(this.openPose.size * 0.9, this.readPose.size, s),
      turn: easeOutCubic(Math.min(1, o / 0.6)),
      slide: s,
    };

    if (this.reduced && this.hero) {
      this.hero.setPose(this.targetState.x, this.targetState.y, this.targetState.size);
      this.hero.setTurn(1.5 * this.targetState.turn, TURN_AXIS);
    }

    if (this.titleEl) {
      this.titleEl.style.transform = `translateY(${(-140 * s).toFixed(1)}px)`;
      this.titleEl.style.opacity = String(1 - easeInQuad(Math.min(1, o / FADE_OUT)));
    }
    if (this.markEl) {
      this.markEl.style.opacity = String(norm(o, READ_AT - 0.1, 0.2));
    }
    if (this.readingEl) {
      const enter = easeOutQuad(norm(o, READ_AT - 0.1, 0.1));
      this.readingEl.style.opacity = String(enter);
      this.readingEl.style.transform = `translateY(${(28 * (1 - enter)).toFixed(1)}px)`;
      this.readingEl.progress = norm(o, READ_AT, 1 - READ_AT);
    }
    if (this.captionEl) {
      const enter = easeOutQuad(norm(o, READ_AT, 0.3));
      this.captionEl.style.opacity = String(enter);
      this.captionEl.style.transform = `translateY(${(14 * (1 - enter)).toFixed(1)}px)`;
      this.captionEl.style.left = `${Math.max(16, Math.round(this.readPose.x - this.readPose.size / 2 + 8))}px`;
      this.captionEl.style.top = `${Math.round(this.readPose.y + this.readPose.size / 2 + 2)}px`;
    }
    this.progressEl?.style.setProperty('--protein-progress', String(o));
    this.toggleAttribute('data-protein-read', o > READ_AT);
  };

  private stepHero(dt: number) {
    if (!this.curState) return;
    const k = 1 - Math.exp(-dt / TAU);
    for (const key of ['x', 'y', 'size', 'turn', 'slide'] as const) {
      const diff = this.targetState[key] - this.curState[key];
      this.curState[key] = Math.abs(diff) < 0.001 ? this.targetState[key] : this.curState[key] + diff * k;
    }
    this.applyHeroPose(this.curState);
  }

  private applyHeroPose(s: { x: number; y: number; size: number; turn: number; slide: number }) {
    if (!this.hero) return;
    this.hero.setPose(s.x, s.y, s.size);
    this.hero.setTurn(1.5 * s.turn, TURN_AXIS);
    this.hero.setTurnRate(0.1 * s.turn);
    this.hero.set('groundTilt', s.slide);
    this.hero.set('groundSpot', lerp(OPEN_SPOT.spot, READ_SPOT.spot, s.slide));
    this.hero.set('groundSpotX', lerp(OPEN_SPOT.x, READ_SPOT.x, s.slide));
    this.hero.set('groundSpotY', lerp(OPEN_SPOT.y, READ_SPOT.y, s.slide));
    this.hero.set('groundSpotSize', lerp(OPEN_SPOT.size, READ_SPOT.size, s.slide));
    this.hero.set('groundSpotDrift', OPEN_SPOT.drift * (1 - s.slide));
  }
}

if (!customElements.get('protein-hero')) {
  customElements.define('protein-hero', ProteinHeroElement);
}
