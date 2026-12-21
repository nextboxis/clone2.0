import { easeBackOut, easeOutCubic, observeOnceInView, prefersReducedMotion } from '../lib/motion';

const VIEW_W = 1294;
const VIEW_H = 393;
const HUB_X = { inbound: 534.084, outbound: 773.145 } as const;
const HUB_Y = 195.808;
const CURVE_FACTOR = { plate: 0.4062, prism: 0.36 };
const DRAG_MAX = 120;
const DRAG_SENS = 0.2;
const SPRING_BACK_MS = 550;
const springEase = easeBackOut(1.6);

type Side = 'inbound' | 'outbound';

interface DiagramNode {
  group: SVGGElement;
  inner: SVGGElement | null;
  line: SVGPathElement | null;
  lights: SVGElement[];
  beams: SVGPathElement[];
  order: number;
  side: Side;
  originX: number;
  originY: number;
  pullX: number;
  pullY: number;
  homeRaf: number | null;
}

function buildBezier(side: Side, x: number, y: number): string {
  const hx = HUB_X[side];
  const dir = side === 'inbound' ? 1 : -1;
  const dx = (hx - x) * dir;
  const p0 = `${x.toFixed(2)} ${y.toFixed(2)}`;
  const p3 = `${hx.toFixed(2)} ${HUB_Y.toFixed(2)}`;
  const c1 = `${(x + dx * CURVE_FACTOR.plate * dir).toFixed(2)} ${y.toFixed(2)}`;
  const c2 = `${(hx - dx * CURVE_FACTOR.prism * dir).toFixed(2)} ${HUB_Y.toFixed(2)}`;
  return side === 'inbound' ? `M ${p0} C ${c1} ${c2} ${p3}` : `M ${p3} C ${c2} ${c1} ${p0}`;
}

const rubberBand = (d: number) => (DRAG_MAX * d) / (DRAG_MAX / DRAG_SENS + Math.abs(d));

class PipelineDiagramElement extends HTMLElement {
  private svg: SVGSVGElement | null = null;
  private nodes: DiagramNode[] = [];
  private scale = 1;
  private drag: { node: DiagramNode; pointerId: number; startX: number; startY: number } | null = null;
  private ro: ResizeObserver | null = null;
  private io: IntersectionObserver | null = null;
  private active = true;

  connectedCallback() {
    this.active = true;
    this.svg = this.querySelector('svg');
    if (!this.svg) return;
    this.nodes = Array.from(this.svg.querySelectorAll<SVGGElement>('[data-plate]')).map((group) => {
      const id = group.dataset.plate ?? '';
      const beams = Array.from(this.svg!.querySelectorAll<SVGPathElement>(`[data-beam="${id}"]`));
      return {
        group,
        inner: group.querySelector<SVGGElement>('[data-plate-in]'),
        line: beams.find((b) => b.hasAttribute('data-beam-line')) ?? null,
        lights: Array.from(this.svg!.querySelectorAll<SVGElement>(`[data-node-light="${id}"]`)),
        beams,
        order: Number.parseFloat(group.getAttribute('data-order') ?? '0') || 0,
        side: group.dataset.side === 'outbound' ? 'outbound' : 'inbound',
        originX: Number.parseFloat(group.getAttribute('data-anchor-x') ?? '0') || 0,
        originY: Number.parseFloat(group.getAttribute('data-anchor-y') ?? '0') || 0,
        pullX: 0,
        pullY: 0,
        homeRaf: null,
      };
    });

    this.ro = new ResizeObserver(this.syncScale);
    this.ro.observe(this.svg);
    this.syncScale();

    this.addEventListener('pointerdown', this.onDown);
    this.addEventListener('pointermove', this.onMove);
    this.addEventListener('pointerup', this.onUp);
    this.addEventListener('pointercancel', this.onUp);

    if (!prefersReducedMotion()) {
      this.playEntry();
    }
  }

  disconnectedCallback() {
    this.active = false;
    this.ro?.disconnect();
    this.io?.disconnect();
    this.removeEventListener('pointerdown', this.onDown);
    this.removeEventListener('pointermove', this.onMove);
    this.removeEventListener('pointerup', this.onUp);
    this.removeEventListener('pointercancel', this.onUp);
    delete document.documentElement.dataset.grabbing;
    for (const node of this.nodes) {
      if (node.homeRaf !== null) cancelAnimationFrame(node.homeRaf);
    }
  }

  private syncScale = () => {
    const w = this.svg?.getBoundingClientRect().width ?? 0;
    this.scale = w > 0 ? VIEW_W / w : 1;
  };

  private applyPull(node: DiagramNode) {
    node.group.setAttribute('transform', `translate(${node.pullX.toFixed(2)} ${node.pullY.toFixed(2)})`);
    const d = buildBezier(node.side, node.originX + node.pullX, node.originY + node.pullY);
    for (const beam of node.beams) beam.setAttribute('d', d);
  }

  private onDown = (e: PointerEvent) => {
    if (this.drag || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const plate = (e.target as Element | null)?.closest('[data-plate]');
    const node = this.nodes.find((n) => n.group === plate);
    if (!node) return;
    if (node.homeRaf !== null) {
      cancelAnimationFrame(node.homeRaf);
      node.homeRaf = null;
    }
    this.setPointerCapture(e.pointerId);
    e.preventDefault();
    node.group.dataset.dragging = '';
    document.documentElement.dataset.grabbing = '';
    this.drag = { node, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY };
  };

  private onMove = (e: PointerEvent) => {
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;
    const dx = (e.clientX - this.drag.startX) * this.scale;
    const dy = (e.clientY - this.drag.startY) * this.scale;
    this.drag.node.pullX = rubberBand(dx);
    this.drag.node.pullY = rubberBand(dy);
    this.applyPull(this.drag.node);
  };

  private onUp = (e: PointerEvent) => {
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;
    const { node } = this.drag;
    this.drag = null;
    delete node.group.dataset.dragging;
    delete document.documentElement.dataset.grabbing;
    if (this.hasPointerCapture(e.pointerId)) this.releasePointerCapture(e.pointerId);

    const startX = node.pullX;
    const startY = node.pullY;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / SPRING_BACK_MS);
      const k = 1 - springEase(t);
      node.pullX = startX * k;
      node.pullY = startY * k;
      this.applyPull(node);
      if (t < 1) {
        node.homeRaf = requestAnimationFrame(step);
      } else {
        node.pullX = 0;
        node.pullY = 0;
        node.group.removeAttribute('transform');
        node.homeRaf = null;
      }
    };
    node.homeRaf = requestAnimationFrame(step);
  };

  private playEntry() {
    const hub = this.svg?.querySelector<SVGGElement>('[data-prism]');
    const ordered = [...this.nodes].sort((a, b) => a.order - b.order);
    if (hub) hub.style.opacity = '0';
    for (const node of ordered) {
      if (node.inner) node.inner.style.opacity = '0';
      if (node.line) {
        const len = node.line.getTotalLength();
        node.line.style.strokeDasharray = `${len}`;
        node.line.style.strokeDashoffset = `${node.side === 'inbound' ? len : -len}`;
      }
      for (const l of node.lights) l.style.opacity = '0';
    }

    const { ready, observer } = observeOnceInView(this, 0.15);
    this.io = observer;
    void ready.then(() => {
      if (!this.active) return;
      if (hub) {
        hub.style.transition = 'opacity 500ms cubic-bezier(0.23,1,0.32,1), transform 500ms cubic-bezier(0.23,1,0.32,1)';
        hub.style.opacity = '1';
      }
      ordered.forEach((node, idx) => {
        const delay = 180 + idx * 90;
        setTimeout(() => {
          if (!this.active) return;
          if (node.inner) {
            node.inner.style.transition = 'opacity 420ms cubic-bezier(0.23,1,0.32,1)';
            node.inner.style.opacity = '1';
          }
          if (node.line) {
            node.line.style.transition = 'stroke-dashoffset 580ms cubic-bezier(0.23,1,0.32,1)';
            node.line.style.strokeDashoffset = '0';
            setTimeout(() => {
              if (node.line) {
                node.line.style.removeProperty('stroke-dasharray');
                node.line.style.removeProperty('stroke-dashoffset');
                node.line.style.removeProperty('transition');
              }
            }, 620);
          }
          setTimeout(() => {
            if (!this.active) return;
            for (const l of node.lights) {
              l.style.transition = 'opacity 360ms ease';
              l.style.opacity = String(easeOutCubic(1));
            }
          }, 260);
        }, delay);
      });
    });
  }
}

if (!customElements.get('pipeline-diagram')) {
  customElements.define('pipeline-diagram', PipelineDiagramElement);
}
