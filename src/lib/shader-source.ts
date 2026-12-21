import { SHADER_PALETTE } from './palette';

export const REF_WIDTH = 1600;
export const REF_HEIGHT = 900;

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FULL_RECT: CropRect = { x: 0, y: 0, width: REF_WIDTH, height: REF_HEIGHT };

export function computeCrop(viewW: number, viewH: number, alignX = 0.5, alignY = 0.5): CropRect {
  if (viewW <= 0 || viewH <= 0) return FULL_RECT;
  const scale = Math.max(viewW / REF_WIDTH, viewH / REF_HEIGHT);
  const width = Math.min(REF_WIDTH, Math.ceil(viewW / scale));
  const height = Math.min(REF_HEIGHT, Math.ceil(viewH / scale));
  return {
    x: Math.round((REF_WIDTH - width) * alignX),
    y: Math.round((REF_HEIGHT - height) * (1 - alignY)),
    width,
    height,
  };
}

export function sameRect(a: CropRect, b: CropRect): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function resizeRenderTarget(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
  tex: WebGLTexture,
  fb: WebGLFramebuffer,
  rect: CropRect
): void {
  canvas.width = rect.width;
  canvas.height = rect.height;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, rect.width, rect.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function waitParallelCompile(gl: WebGL2RenderingContext, program: WebGLProgram): Promise<void> | undefined {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  if (!ext) return undefined;
  return new Promise((resolve) => {
    const check = () => {
      if (gl.getProgramParameter(program, ext.COMPLETION_STATUS_KHR)) {
        resolve();
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export async function createProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
): Promise<WebGLProgram | null> {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const prog = gl.createProgram();
  if (!vert || !frag || !prog) return null;
  gl.attachShader(prog, vert);
  gl.attachShader(prog, frag);
  gl.linkProgram(prog);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  await waitParallelCompile(gl, prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export const WAVE_SPEED = 0.2;
export const COLOR_SPEED = 0.55;
export const PRESS_WAVE_BOOST = 3.5;
export const PRESS_COLOR_BOOST = 1.5;

function hexToVec3(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return `vec3(${r.toFixed(6)}, ${g.toFixed(6)}, ${b.toFixed(6)})`;
}

export const FULLSCREEN_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const OKLAB_GLSL = `
vec3 srgbToLinear(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 linearToSrgb(vec3 c){ c = max(c, 0.0); return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 linearToOklab(vec3 c){
  float l = 0.4122214708*c.r + 0.5363325363*c.g + 0.0514459929*c.b;
  float m = 0.2119034982*c.r + 0.6806995451*c.g + 0.1073969566*c.b;
  float s = 0.0883024619*c.r + 0.2817188376*c.g + 0.6299787005*c.b;
  vec3 q = pow(max(vec3(l,m,s), 0.0), vec3(1.0/3.0));
  return vec3(0.2104542553*q.x + 0.7936177850*q.y - 0.0040720468*q.z,
              1.9779984951*q.x - 2.4285922050*q.y + 0.4505937099*q.z,
              0.0259040371*q.x + 0.7827717662*q.y - 0.8086757660*q.z);
}
vec3 oklabToLinear(vec3 lab){
  float l_ = lab.x + 0.3963377774*lab.y + 0.2158037573*lab.z;
  float m_ = lab.x - 0.1055613458*lab.y - 0.0638541728*lab.z;
  float s_ = lab.x - 0.0894841775*lab.y - 1.2914855480*lab.z;
  vec3 q = vec3(l_*l_*l_, m_*m_*m_, s_*s_*s_);
  return vec3( 4.0767416621*q.x - 3.3077115913*q.y + 0.2309699292*q.z,
              -1.2684380046*q.x + 2.6097574011*q.y - 0.3413193965*q.z,
              -0.0041960863*q.x - 0.7034186147*q.y + 1.7076147010*q.z);
}`;

const NOISE_GLSL = `
vec2 hash2(vec2 p){
  p = vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)));
  return -1.0 + 2.0*fract(sin(p)*43758.5453123);
}
float gnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(dot(hash2(i+vec2(0,0)), f-vec2(0,0)), dot(hash2(i+vec2(1,0)), f-vec2(1,0)), u.x),
             mix(dot(hash2(i+vec2(0,1)), f-vec2(0,1)), dot(hash2(i+vec2(1,1)), f-vec2(1,1)), u.x), u.y);
}`;

const [s0, s1, s2] = SHADER_PALETTE.stops;

export const SCENE_FRAG = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes, uOrigin;
uniform float uWaveT, uColorT, uPress, uOpacity, uDrift;
uniform vec2 uPointer;

const float TAU = 6.28318530718;
const vec2 START = vec2(0.0, 0.8957064485252411);
const vec2 END = vec2(1.0285968956385796, 1.222422273823029);
const float SPREAD = 0.45, SOFTNESS_P = 1.5, AMPLITUDE = 3.2, FREQUENCY = 0.2;
const float LINE_COUNT = 7.0, LINE_WIDTH = 0.0;
const float COLOR_SCALE = 1.0, COLOR_VARIANCE = 1.0;
const float ENG_ANGLE = 8.0, ENG_FREQ = 90.0, ENG_RELIEF = 0.6;
const float ENG_WAVINESS = 0.35, ENG_CONTRAST = 1.4, ENG_OPACITY = 0.08;
const float DISRUPT_REACH = 0.4, DISRUPT_PUSH = 0.12, DISRUPT_CHURN = 2.5;
const vec3 GROUND = ${hexToVec3(SHADER_PALETTE.ground)};
${OKLAB_GLSL}
${NOISE_GLSL}

vec3 gradient(float t){
  vec3 a0 = linearToOklab(srgbToLinear(${hexToVec3(s0.color)}));
  vec3 a1 = linearToOklab(srgbToLinear(${hexToVec3(s1.color)}));
  vec3 a2 = linearToOklab(srgbToLinear(${hexToVec3(s2.color)}));
  t = clamp(t, 0.0, 1.0);
  float p1 = ${s1.position.toFixed(6)};
  vec3 lab = t < p1 ? mix(a0, a1, t/p1) : mix(a1, a2, (t-p1)/(1.0-p1));
  return linearToSrgb(oklabToLinear(lab));
}

vec4 strands(vec2 uv){
  float aspect = uRes.x / max(uRes.y, 1e-6);
  vec2 sp = vec2(START.x*aspect, 1.0-START.y);
  vec2 ep = vec2(END.x*aspect, 1.0-END.y);
  vec2 auv = vec2(uv.x*aspect, uv.y);
  vec2 fromPointer = auv - vec2(uPointer.x*aspect, uPointer.y);
  float pointerDist = length(fromPointer);
  float grip = exp(-pointerDist*pointerDist/(DISRUPT_REACH*DISRUPT_REACH))*uPress;
  auv += fromPointer/max(pointerDist, 1e-5)*grip*DISRUPT_PUSH;
  vec2 dir = ep - sp;
  float len = max(length(dir), 1e-6);
  vec2 nd = dir/len;
  vec2 perp = vec2(-nd.y, nd.x);
  vec2 rel = auv - sp;
  float progress = dot(rel, nd)/len;
  float perpDist = dot(rel, perp);
  float thickness = LINE_WIDTH*0.07;
  float softness = SOFTNESS_P*0.08 + 0.0008;
  float denom = max(LINE_COUNT-1.0, 1.0);
  vec3 acc = vec3(0.0);
  float accW = 0.0;
  float waveBase = progress*TAU*FREQUENCY;
  float shimBase = progress*8.0 + uWaveT*2.0;
  float colorBase = progress*COLOR_SCALE + uColorT;
  int n = int(LINE_COUNT + 0.5);
  for (int idx = 0; idx < n; idx++){
    float fi = float(idx);
    float norm = fi/denom;
    float phase = fi*0.9;
    float strandT = uWaveT*(norm*0.6 + 0.7);
    float wave = sin(waveBase + strandT + phase) + sin(waveBase*2.1 - strandT*0.7 + phase)*0.5;
    float centre = (norm - 0.5)*SPREAD + wave*AMPLITUDE*0.06*(1.0 + grip*DISRUPT_CHURN) + uDrift*(1.0 + norm*0.35);
    float dd = abs(perpDist - centre);
    float line = 1.0 - smoothstep(thickness, thickness + softness, dd);
    float shimmer = sin(shimBase + fi)*0.15 + 0.85;
    float cc = colorBase + norm*COLOR_VARIANCE;
    float coord = 1.0 - abs(fract(cc*0.5)*2.0 - 1.0);
    float w = line*shimmer;
    acc += gradient(coord)*w;
    accW += w;
  }
  return vec4(acc/max(accW, 1e-4), clamp(accW, 0.0, 1.0));
}

float plate(vec2 p, float angleDeg, float freq, float reliefPhase, float level, float aa){
  float a = radians(angleDeg);
  float w = p.x*-sin(a) + p.y*cos(a);
  float v = cos(w*freq*TAU + reliefPhase);
  float thr = mix(-1.15, 1.15, clamp(level, 0.0, 1.0));
  return smoothstep(thr - aa, thr + aa, v);
}

vec3 blendOverlay(vec3 b, vec3 s){
  return mix(2.0*b*s, 1.0 - 2.0*(1.0-b)*(1.0-s), step(vec3(0.5), b));
}

void main(){
  vec2 frag = gl_FragCoord.xy + uOrigin;
  vec2 uv = vec2(1.0 - frag.x / uRes.x, frag.y / uRes.y);
  float aspect = uRes.x / max(uRes.y, 1e-6);
  vec3 col = GROUND;
  vec4 st = strands(uv);
  col = mix(col, st.rgb, st.a*uOpacity);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float level = clamp(0.5 + (lum - 0.5)*ENG_CONTRAST, 0.0, 1.0);
  vec2 pa = vec2(uv.x*aspect, uv.y);
  vec2 p = pa + vec2(gnoise(pa*3.1), gnoise(pa*3.1 + vec2(7.31,3.77)))*(ENG_WAVINESS*0.06);
  float aa = clamp(ENG_FREQ*TAU/max(uRes.y, 1.0), 0.02, 1.0);
  float cover = plate(p, ENG_ANGLE, ENG_FREQ, ENG_RELIEF*level*9.42, level, aa);
  vec3 ink = mix(vec3(1.0), vec3(0.0), cover);
  col = mix(col, blendOverlay(col, ink), ENG_OPACITY);
  outColor = vec4(col, 1.0);
}`;

const WIPE_TAIL = `
  float d = (uv.x + uv.y)*0.5;
  float lum = clamp((dot(col, vec3(0.299, 0.587, 0.114)) - 0.12)/0.5, 0.0, 1.0);
  float edge = uWipe + lum*uLead;
  float behind = 1.0 - smoothstep(edge, edge + uFeather, d);
  float alpha = mix(behind, 1.0 - behind, uErase);
  outColor = vec4(col*alpha, alpha);`;

const buildWaterFrag = (withWipe: boolean) => `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uRes, uOrigin, uView;
${withWipe ? 'uniform float uWipe, uFeather, uLead, uErase;' : ''}
const float RADIUS = 3.0, PAPER = 0.05;
${NOISE_GLSL}
void main(){
  vec2 frag = gl_FragCoord.xy + uOrigin;
  vec2 uv = frag / uRes;
  vec2 base = frag + vec2(gnoise(uv*12.0), gnoise(uv*12.0 + vec2(4.7,9.1)))*RADIUS;
  vec3 sum = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 12; i++){
    float a = 6.28318530718*float(i)/12.0;
    for (int r = 1; r <= 2; r++){
      float rad = RADIUS*float(r)/2.0;
      float w = 1.0/(1.0 + rad);
      sum += texture(uTex, (base + vec2(cos(a), sin(a))*rad - uOrigin)/uView).rgb * w;
      wsum += w;
    }
  }
  vec3 col = sum/wsum;
  float grain = gnoise(frag*0.9)*0.5 + 0.5;
  col = mix(col, col*(0.85 + 0.3*grain), PAPER);
${withWipe ? WIPE_TAIL : '  outColor = vec4(col, 1.0);'}
}`;

export const WATER_FRAG = buildWaterFrag(false);
export const CURTAIN_WATER_FRAG = buildWaterFrag(true);
