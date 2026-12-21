import { damp, isFinePointer, prefersReducedMotion } from '../lib/motion';
import {
  COLOR_SPEED,
  FULLSCREEN_VERT,
  FULL_RECT,
  PRESS_COLOR_BOOST,
  PRESS_WAVE_BOOST,
  REF_HEIGHT,
  REF_WIDTH,
  SCENE_FRAG,
  WATER_FRAG,
  WAVE_SPEED,
  computeCrop,
  createProgram,
  resizeRenderTarget,
  sameRect,
  type CropRect,
} from '../lib/shader-source';

const INITIAL_PHASE = 2.4;
const MAX_DT = 1 / 30;
const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, summary, [role='button']";

class GlowingSticksElement extends HTMLElement {
  static observedAttributes = ['data-paused'];

  private canvas: HTMLCanvasElement | null = null;
  private label: HTMLElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private sceneProg: WebGLProgram | null = null;
  private waterProg: WebGLProgram | null = null;
  private tex: WebGLTexture | null = null;
  private fb: WebGLFramebuffer | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> | null = null;
  private rect: CropRect = FULL_RECT;
  private rafId: number | null = null;
  private lastTs: number | null = null;
  private waveT = INITIAL_PHASE * WAVE_SPEED;
  private colorT = INITIAL_PHASE * COLOR_SPEED;
  private inView = false;
  private ready = false;
  private mountGen = 0;
  private io: IntersectionObserver | null = null;
  private ro: ResizeObserver | null = null;
  private hostEl: HTMLElement | null = null;
  private alignX = 0.5;
  private alignY = 0.5;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;
  private targetX = 0;
  private targetY = 0;
  private curX = 0;
  private curY = 0;
  private pressed = false;
  private pressAmt = 0;
  private showLabel = false;

  connectedCallback() {
    this.canvas = this.querySelector('[data-sticks-canvas]');
    if (this.canvas) {
      void this.init(this.canvas);
    }
  }

  disconnectedCallback() {
    this.mountGen += 1;
    this.stop();
    this.unbindPointer();
    this.io?.disconnect();
    this.ro?.disconnect();
    this.io = null;
    this.ro = null;
    this.disposeGL();
  }

  attributeChangedCallback(_name: string, oldVal: string | null, newVal: string | null) {
    if (oldVal === newVal || !this.gl) return;
    if (this.hasAttribute('data-paused')) this.stop();
    else if (this.inView) this.start();
  }

  private getOpacity(): number {
    const raw = this.getAttribute('data-opacity');
    const n = raw === null ? 1 : Number.parseFloat(raw);
    return Number.isFinite(n) ? n : 1;
  }

  private onPointerEnter = (e: PointerEvent) => {
    this.updatePointer(e);
    this.curX = this.targetX;
    this.curY = this.targetY;
  };

  private onPointerMove = (e: PointerEvent) => {
    this.updatePointer(e);
    this.setLabelVisible(isFinePointer(e) && !this.isInteractiveTarget(e));
  };

  private onPointerLeave = () => {
    this.setLabelVisible(false);
    this.releasePress();
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || this.isInteractiveTarget(e)) return;
    if (isFinePointer(e)) e.preventDefault();
    this.pressed = true;
    window.addEventListener('pointerup', this.releasePress);
    window.addEventListener('pointercancel', this.releasePress);
    window.addEventListener('blur', this.releasePress);
  };

  private releasePress = () => {
    if (!this.pressed) return;
    this.pressed = false;
    window.removeEventListener('pointerup', this.releasePress);
    window.removeEventListener('pointercancel', this.releasePress);
    window.removeEventListener('blur', this.releasePress);
  };

  private isInteractiveTarget(e: PointerEvent): boolean {
    return e.target instanceof Element && e.target.closest(INTERACTIVE_SELECTOR) !== null;
  }

  private setLabelVisible(next: boolean) {
    if (next === this.showLabel) return;
    this.showLabel = next;
    if (next) this.dataset.sticksLabel = '';
    else delete this.dataset.sticksLabel;
  }

  private updatePointer(e: PointerEvent) {
    const box = this.getBoundingClientRect();
    this.scale = Math.max(box.width / REF_WIDTH, box.height / REF_HEIGHT);
    this.offsetX = (box.width - REF_WIDTH * this.scale) * this.alignX;
    this.offsetY = (box.height - REF_HEIGHT * this.scale) * this.alignY;
    this.targetX = e.clientX - box.left;
    this.targetY = e.clientY - box.top;
  }

  private bindPointer() {
    if (this.hostEl || !this.hasAttribute('data-interactive') || prefersReducedMotion()) return;
    this.hostEl = this.parentElement;
    this.hostEl?.addEventListener('pointerenter', this.onPointerEnter);
    this.hostEl?.addEventListener('pointermove', this.onPointerMove);
    this.hostEl?.addEventListener('pointerleave', this.onPointerLeave);
    this.hostEl?.addEventListener('pointerdown', this.onPointerDown);
  }

  private unbindPointer() {
    this.releasePress();
    this.setLabelVisible(false);
    this.hostEl?.removeEventListener('pointerenter', this.onPointerEnter);
    this.hostEl?.removeEventListener('pointermove', this.onPointerMove);
    this.hostEl?.removeEventListener('pointerleave', this.onPointerLeave);
    this.hostEl?.removeEventListener('pointerdown', this.onPointerDown);
    this.hostEl = null;
  }

  private start() {
    if (this.rafId !== null || this.hasAttribute('data-paused')) return;
    if (prefersReducedMotion()) {
      this.draw();
      return;
    }
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
      this.lastTs = null;
    }
  }

  private tick = (ts: number) => {
    const dt = this.lastTs === null ? 0 : Math.min((ts - this.lastTs) / 1000, MAX_DT);
    this.lastTs = ts;
    this.pressAmt = damp(this.pressAmt, this.pressed ? 1 : 0, dt, this.pressed ? 0.16 : 0.6);
    this.curX = damp(this.curX, this.targetX, dt, 0.11);
    this.curY = damp(this.curY, this.targetY, dt, 0.11);
    if (this.label) {
      const s = 1 - this.pressAmt * 0.08;
      this.label.style.transform = `translate3d(${this.curX}px, ${this.curY}px, 0) scale(${s})`;
    }
    this.waveT += dt * WAVE_SPEED * (1 + this.pressAmt * PRESS_WAVE_BOOST);
    this.colorT += dt * COLOR_SPEED * (1 + this.pressAmt * PRESS_COLOR_BOOST);
    this.draw();
    this.rafId = requestAnimationFrame(this.tick);
  };

  private async init(canvas: HTMLCanvasElement) {
    const gen = this.mountGen;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return;
    const [sceneProg, waterProg] = await Promise.all([
      createProgram(gl, FULLSCREEN_VERT, SCENE_FRAG),
      createProgram(gl, FULLSCREEN_VERT, WATER_FRAG),
    ]);
    if (gen !== this.mountGen || !sceneProg || !waterProg) return;

    const [posX, posY] = getComputedStyle(canvas).objectPosition.split(' ');
    this.alignX = (Number.parseFloat(posX) || 50) / 100;
    this.alignY = (Number.parseFloat(posY) || 50) / 100;

    const tex = gl.createTexture();
    const fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.gl = gl;
    this.sceneProg = sceneProg;
    this.waterProg = waterProg;
    this.tex = tex;
    this.fb = fb;
    this.uniforms = {
      sceneRes: gl.getUniformLocation(sceneProg, 'uRes'),
      sceneOrigin: gl.getUniformLocation(sceneProg, 'uOrigin'),
      sceneWave: gl.getUniformLocation(sceneProg, 'uWaveT'),
      sceneColor: gl.getUniformLocation(sceneProg, 'uColorT'),
      scenePointer: gl.getUniformLocation(sceneProg, 'uPointer'),
      scenePress: gl.getUniformLocation(sceneProg, 'uPress'),
      sceneOpacity: gl.getUniformLocation(sceneProg, 'uOpacity'),
      sceneDrift: gl.getUniformLocation(sceneProg, 'uDrift'),
      waterRes: gl.getUniformLocation(waterProg, 'uRes'),
      waterOrigin: gl.getUniformLocation(waterProg, 'uOrigin'),
      waterView: gl.getUniformLocation(waterProg, 'uView'),
      waterTex: gl.getUniformLocation(waterProg, 'uTex'),
    };
    this.label = this.querySelector('[data-sticks-label]');
    this.syncSize(true);
    this.draw();
    this.bindPointer();

    this.io = new IntersectionObserver(
      (entries) => {
        this.inView = entries.some((e) => e.isIntersecting);
        if (this.inView) this.start();
        else this.stop();
      },
      { threshold: 0.01 }
    );
    this.io.observe(this);

    this.ro = new ResizeObserver(() => {
      if (this.syncSize()) this.draw();
    });
    this.ro.observe(this);
  }

  private syncSize(force = false): boolean {
    if (!this.gl || !this.canvas || !this.tex || !this.fb) return false;
    const next = computeCrop(this.clientWidth, this.clientHeight, this.alignX, this.alignY);
    if (!force && sameRect(next, this.rect)) return false;
    this.rect = next;
    resizeRenderTarget(this.gl, this.canvas, this.tex, this.fb, next);
    return true;
  }

  private draw() {
    const { gl, uniforms: u, sceneProg, waterProg, fb, tex } = this;
    if (!gl || !u || !sceneProg || !waterProg || !fb || !tex) return;
    const refScaledW = REF_WIDTH * this.scale;
    const px = refScaledW > 0 ? (this.curX - this.offsetX) / refScaledW : 0;
    const py = this.scale > 0 ? (this.curY - this.offsetY) / (REF_HEIGHT * this.scale) : 0;
    const r = this.rect;

    gl.viewport(0, 0, r.width, r.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.useProgram(sceneProg);
    gl.uniform2f(u.sceneRes, REF_WIDTH, REF_HEIGHT);
    gl.uniform2f(u.sceneOrigin, r.x, r.y);
    gl.uniform1f(u.sceneWave, this.waveT);
    gl.uniform1f(u.sceneColor, this.colorT);
    gl.uniform1f(u.scenePress, this.pressAmt);
    gl.uniform1f(u.sceneOpacity, this.getOpacity());
    gl.uniform1f(u.sceneDrift, 0);
    gl.uniform2f(u.scenePointer, 1 - px, 1 - py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(waterProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(u.waterTex, 0);
    gl.uniform2f(u.waterRes, REF_WIDTH, REF_HEIGHT);
    gl.uniform2f(u.waterOrigin, r.x, r.y);
    gl.uniform2f(u.waterView, r.width, r.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!this.ready) {
      this.ready = true;
      this.dataset.sticksReady = '';
    }
  }

  private disposeGL() {
    if (!this.gl) return;
    this.gl.deleteFramebuffer(this.fb);
    this.gl.deleteTexture(this.tex);
    this.gl.deleteProgram(this.sceneProg);
    this.gl.deleteProgram(this.waterProg);
    this.gl = null;
    this.fb = null;
    this.tex = null;
    this.sceneProg = null;
    this.waterProg = null;
    this.uniforms = null;
  }
}

if (!customElements.get('glowing-sticks')) {
  customElements.define('glowing-sticks', GlowingSticksElement);
}
