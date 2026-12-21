import { prefersReducedMotion } from '../lib/motion';

class ReadingTextElement extends HTMLElement {
  private target: HTMLElement | null = null;
  private words: HTMLSpanElement[] = [];
  private _progress = 0;
  private onScrollBound: (() => void) | null = null;

  get progress() {
    return this._progress;
  }

  set progress(val: number) {
    this._progress = Math.min(1, Math.max(0, val));
    this.style.setProperty('--reading-progress', String(this._progress));
  }

  connectedCallback() {
    this.target = this.querySelector('[data-reading-text]');
    if (!this.target) return;
    if (prefersReducedMotion()) {
      this.progress = 1;
      return;
    }
    this.splitWords();
    if (!this.hasAttribute('data-driven')) {
      this.onScrollBound = () => this.updateScrollProgress();
      window.addEventListener('scroll', this.onScrollBound, { passive: true });
      this.updateScrollProgress();
    }
  }

  disconnectedCallback() {
    if (this.onScrollBound) {
      window.removeEventListener('scroll', this.onScrollBound);
      this.onScrollBound = null;
    }
  }

  private splitWords() {
    if (!this.target) return;
    const text = this.target.textContent ?? '';
    const tokens = text.split(/(\s+)/);
    this.target.textContent = '';
    this.words = [];
    let idx = 0;
    for (const token of tokens) {
      if (!token) continue;
      if (/^\s+$/.test(token)) {
        this.target.appendChild(document.createTextNode(token));
      } else {
        const span = document.createElement('span');
        span.textContent = token;
        span.style.setProperty('--word', String(idx));
        span.style.opacity =
          'calc(var(--reading-unread) + (1 - var(--reading-unread)) * clamp(0, (var(--reading-progress, 0) - var(--word) * ((var(--reading-span) - var(--reading-fade)) / max(1, var(--reading-words) - 1))) / var(--reading-fade), 1))';
        span.style.transition = 'opacity 140ms linear';
        this.target.appendChild(span);
        this.words.push(span);
        idx++;
      }
    }
    this.style.setProperty('--reading-words', String(this.words.length));
    this.target.style.removeProperty('opacity');
  }

  private updateScrollProgress() {
    const rect = this.getBoundingClientRect();
    const vh = window.innerHeight;
    const start = vh * 0.9;
    const end = vh * 0.42;
    const progress = (start - rect.top) / Math.max(1, start - end + rect.height * 0.35);
    this.progress = progress;
  }
}

if (!customElements.get('reading-text')) {
  customElements.define('reading-text', ReadingTextElement);
}
