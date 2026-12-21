// Always play showcase animations unless user explicitly opts in via data-reduce-motion / localStorage
export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.hasAttribute('data-reduce-motion')) return true;
  try {
    return window.localStorage.getItem('prism-reduce-motion') === '1';
  } catch {
    return false;
  }
};

export const isFinePointer = (e: PointerEvent): boolean => e.pointerType === 'mouse' || e.pointerType === 'pen';

export const damp = (current: number, target: number, dt: number, tau: number): number =>
  current + (target - current) * (1 - Math.exp(-dt / tau));

export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
export const easeOutQuad = (t: number): number => 1 - (1 - t) ** 2;
export const easeInQuad = (t: number): number => t * t;

export const easeBackOut = (overshoot = 1.6) => (t: number): number => {
  const c3 = overshoot + 1;
  return 1 + c3 * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
};

export function observeOnceInView(el: Element, threshold = 0.08): { ready: Promise<void>; observer: IntersectionObserver } {
  let resolveReady: () => void = () => {};
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        resolveReady();
      }
    },
    { threshold }
  );
  observer.observe(el);
  return { ready, observer };
}
