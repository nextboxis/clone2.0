import { easeOutCubic, observeOnceInView, prefersReducedMotion } from '../lib/motion';

class AnimatedRevealElement extends HTMLElement {
  private io: IntersectionObserver | null = null;
  private active = true;

  connectedCallback() {
    this.active = true;
    const items = Array.from(this.querySelectorAll<HTMLElement>('[data-reveal-item]'));
    const targets = items.length > 0 ? items : [this];
    if (prefersReducedMotion()) {
      this.style.removeProperty('opacity');
      return;
    }
    for (const el of targets) {
      el.style.opacity = '0';
      el.style.transform = 'translate3d(0, 16px, 0)';
    }
    const delay = (Number.parseFloat(this.getAttribute('data-delay') ?? '0') || 0) * 1000;
    const stagger = (Number.parseFloat(this.getAttribute('data-stagger') ?? '0.05') || 0.05) * 1000;

    const { ready, observer } = observeOnceInView(this, 0.08);
    this.io = observer;
    void ready.then(() => {
      if (!this.active) return;
      targets.forEach((el, i) => {
        const startAt = performance.now() + delay + i * stagger;
        const duration = 600;
        const step = (now: number) => {
          if (!this.active) return;
          const elapsed = now - startAt;
          if (elapsed < 0) {
            requestAnimationFrame(step);
            return;
          }
          const t = Math.min(1, elapsed / duration);
          const e = easeOutCubic(t);
          el.style.opacity = String(e);
          el.style.transform = `translate3d(0, ${(1 - e) * 16}px, 0)`;
          if (t < 1) {
            requestAnimationFrame(step);
          } else {
            el.style.removeProperty('opacity');
            el.style.removeProperty('transform');
          }
        };
        requestAnimationFrame(step);
      });
    });
  }

  disconnectedCallback() {
    this.active = false;
    this.io?.disconnect();
    this.io = null;
  }
}

if (!customElements.get('animated-reveal')) {
  customElements.define('animated-reveal', AnimatedRevealElement);
}
