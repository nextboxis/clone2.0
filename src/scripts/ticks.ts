import { prefersReducedMotion } from '../lib/motion';

const TICK_W = 2;
const TICK_H = 6;
const STEP_X = 6;
const STEP_Y = 9;
const MIN_ALPHA = 0.21;
const FRAME_INTERVAL = 90;
const PHASE_SPEED = 0.0011;
const ORIGINS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;

interface Tick {
  x: number;
  y: number;
  alpha: number;
  phase: number;
}

function edgeFade(dist: number, size: number, fade: number): number {
  return fade <= 0 ? 1 : Math.max(0, 1 - dist / (size * fade));
}

class TicksCanvasElement extends HTMLElement {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private ticks: Tick[] = [];
  private color = '';
  private width = 0;
  private height = 0;
  private ro: ResizeObserver | null = null;
  private rafId = 0;
  private lastDraw = 0;

  private get origin() {
    return ORIGINS.find((o) => o === this.dataset.origin) ?? 'edges';
  }

  private get scale() {
    const n = Number.parseFloat(this.dataset.scale ?? '');
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  private get fade() {
    const n = Number.parseFloat(this.dataset.fade ?? '');
    return Number.isFinite(n) ? Math.max(0, n) : this.origin === 'edges' ? 0.3 : 1;
  }

  connectedCallback() {
    this.canvas = this.querySelector('[data-ticks]');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    if (!this.ctx) return;
    this.ro = new ResizeObserver(this.rebuild);
    this.ro.observe(this);
  }

  disconnectedCallback() {
    this.ro?.disconnect();
    this.ro = null;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.ticks = [];
  }

  private rebuild = () => {
    const { canvas, ctx } = this;
    if (!canvas || !ctx) return;
    const { width: w, height: h } = this.getBoundingClientRect();
    if (w < 1 || h < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.color = getComputedStyle(this).color;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fade = this.fade;
    const origin = this.origin;
    const scale = this.scale;
    const isCorner = origin !== 'edges';
    const sx = STEP_X * scale;
    const sy = STEP_Y * scale;
    const cols = Math.ceil(w / sx);
    const rows = Math.ceil(h / sy);
    const fromRight = origin.endsWith('right');
    const fromTop = origin.startsWith('top');
    const startX = fromRight ? w - (cols - 1) * sx - TICK_W * scale : 0;
    let startY = (h - rows * sy) / 2;
    if (fromTop) startY = 0;
    else if (isCorner) startY = h - (rows - 1) * sy - TICK_H * scale;

    const list: Tick[] = [];
    for (let cx = 0; cx < cols; cx++) {
      const x = startX + cx * sx;
      const fx = edgeFade(isCorner ? (fromRight ? w - x : x) : Math.min(x, w - x), w, fade);
      if (fx <= 0) continue;
      for (let ry = 0; ry < rows; ry++) {
        const y = startY + ry * sy;
        let prob = fx;
        if (isCorner) prob = Math.min(1, prob * edgeFade(fromTop ? y : h - y, h, fade) / 0.45);
        if (Math.random() > prob ** 1.3) continue;
        list.push({
          x,
          y,
          alpha: (MIN_ALPHA + Math.random() * (1 - MIN_ALPHA)) * prob,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    this.ticks = list;
    if (prefersReducedMotion()) {
      cancelAnimationFrame(this.rafId);
      this.draw(0);
      return;
    }
    this.rafId ||= requestAnimationFrame(this.loop);
  };

  private loop = (ts: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    if (ts - this.lastDraw < FRAME_INTERVAL) return;
    this.lastDraw = ts;
    this.draw(ts);
  };

  private draw(ts: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const s = this.scale;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = this.color;
    for (const tick of this.ticks) {
      const pulse = ts ? 0.55 + 0.45 * Math.sin(ts * PHASE_SPEED + tick.phase) : 1;
      ctx.globalAlpha = tick.alpha * pulse;
      ctx.fillRect(tick.x, tick.y, TICK_W * s, TICK_H * s);
    }
    ctx.globalAlpha = 1;
  }
}

if (!customElements.get('ticks-canvas')) {
  customElements.define('ticks-canvas', TicksCanvasElement);
}
