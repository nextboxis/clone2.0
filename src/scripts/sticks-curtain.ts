import { easeOutCubic, prefersReducedMotion } from '../lib/motion';
import {
  COLOR_SPEED,
  CURTAIN_WATER_FRAG,
  FULLSCREEN_VERT,
  FULL_RECT,
  REF_HEIGHT,
  REF_WIDTH,
  SCENE_FRAG,
  WAVE_SPEED,
  computeCrop,
  createProgram,
  resizeRenderTarget,
  sameRect,
  type CropRect,
} from '../lib/shader-source';

const WAVE_RATE = WAVE_SPEED * 1.4;
const COLOR_RATE = COLOR_SPEED;
const COVER_MS = 650;
const REVEAL_MS = 780;

class SticksCurtainElement extends HTMLElement {
  private canvas: HTMLCanvasElement | null = null;
  private mark: HTMLElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private sceneProg: WebGLProgram | null = null;
  private waterProg: WebGLProgram | null = null;
  private tex: WebGLTexture | null = null;
  private fb: WebGLFramebuffer | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> | null = null;
  private rect: CropRect = FULL_RECT;
  private waveT = 2.4 * WAVE_RATE;
  private colorT = 2.4 * COLOR_RATE;
  private wipe = -0.4;
  private drift = 0.45;
  private erase = false;
  private animId: number | null = null;

  connectedCallback() {
    this.canvas = this.querySelector('[data-curtain-canvas]');
    this.mark = this.querySelector('[data-curtain-mark]');
    if (!this.canvas || prefersReducedMotion()) return;
    const init = () => void this.setup();
    if ('requestIdleCallback' in window) window.requestIdleCallback(init);
    else setTimeout(init, 0);
  }

  private async setup() {
    if (!this.canvas || this.gl) return;
    const gl = this.canvas.getContext('webgl2', { antialias: false, alpha: true });
    if (!gl) return;
    const [sceneProg, waterProg] = await Promise.all([
      createProgram(gl, FULLSCREEN_VERT, SCENE_FRAG),
      createProgram(gl, FULLSCREEN_VERT, CURTAIN_WATER_FRAG),
    ]);
    if (!sceneProg || !waterProg) return;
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
      sceneOpacity: gl.getUniformLocation(sceneProg, 'uOpacity'),
      sceneDrift: gl.getUniformLocation(sceneProg, 'uDrift'),
      waterRes: gl.getUniformLocation(waterProg, 'uRes'),
      waterOrigin: gl.getUniformLocation(waterProg, 'uOrigin'),
      waterView: gl.getUniformLocation(waterProg, 'uView'),
      waterTex: gl.getUniformLocation(waterProg, 'uTex'),
      waterWipe: gl.getUniformLocation(waterProg, 'uWipe'),
      waterFeather: gl.getUniformLocation(waterProg, 'uFeather'),
      waterLead: gl.getUniformLocation(waterProg, 'uLead'),
      waterErase: gl.getUniformLocation(waterProg, 'uErase'),
    };
    this.syncSize(true);
  }

  private syncSize(force = false) {
    if (!this.gl || !this.canvas || !this.tex || !this.fb) return;
    const next = computeCrop(window.innerWidth, window.innerHeight);
    if (!force && sameRect(next, this.rect)) return;
    this.rect = next;
    resizeRenderTarget(this.gl, this.canvas, this.tex, this.fb, next);
  }

  private animateWipe(duration: number, targetDrift: number, isErase: boolean): Promise<void> {
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.erase = isErase;
    const startWipe = -0.4;
    const endWipe = 1.06;
    const startDrift = this.drift;
    const start = performance.now();
    return new Promise((resolve) => {
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const e = easeOutCubic(t);
        this.wipe = startWipe + (endWipe - startWipe) * e;
        this.drift = startDrift + (targetDrift - startDrift) * e;
        this.waveT += 0.016 * WAVE_RATE;
        this.colorT += 0.016 * COLOR_RATE;
        this.draw();
        if (this.mark) {
          this.mark.style.opacity = isErase ? String(Math.max(0, 1 - t * 2)) : String(Math.max(0, (t - 0.3) / 0.7));
        }
        if (t < 1) {
          this.animId = requestAnimationFrame(step);
        } else {
          this.animId = null;
          resolve();
        }
      };
      this.animId = requestAnimationFrame(step);
    });
  }

  public async cover(): Promise<void> {
    if (!this.gl || prefersReducedMotion()) return;
    this.syncSize();
    this.classList.remove('hidden');
    this.drift = 0.45;
    await this.animateWipe(COVER_MS, 0, false);
  }

  public async reveal(): Promise<void> {
    if (!this.gl || prefersReducedMotion()) {
      this.classList.add('hidden');
      return;
    }
    await this.animateWipe(REVEAL_MS, -0.45, true);
    this.classList.add('hidden');
  }

  private draw() {
    const { gl, uniforms: u, sceneProg, waterProg, fb, tex } = this;
    if (!gl || !u || !sceneProg || !waterProg || !fb || !tex) return;
    const r = this.rect;
    gl.viewport(0, 0, r.width, r.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.useProgram(sceneProg);
    gl.uniform2f(u.sceneRes, REF_WIDTH, REF_HEIGHT);
    gl.uniform2f(u.sceneOrigin, r.x, r.y);
    gl.uniform1f(u.sceneWave, this.waveT);
    gl.uniform1f(u.sceneColor, this.colorT);
    gl.uniform1f(u.sceneOpacity, 1);
    gl.uniform1f(u.sceneDrift, this.drift);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(waterProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(u.waterTex, 0);
    gl.uniform2f(u.waterRes, REF_WIDTH, REF_HEIGHT);
    gl.uniform2f(u.waterOrigin, r.x, r.y);
    gl.uniform2f(u.waterView, r.width, r.height);
    gl.uniform1f(u.waterWipe, this.wipe);
    gl.uniform1f(u.waterFeather, 0.16);
    gl.uniform1f(u.waterLead, 0.14);
    gl.uniform1f(u.waterErase, this.erase ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

if (!customElements.get('sticks-curtain')) {
  customElements.define('sticks-curtain', SticksCurtainElement);
}
