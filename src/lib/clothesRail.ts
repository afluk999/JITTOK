/*
 * The clothes rail in the New drop section, drawn with plain WebGL.
 *
 * Every shirt is built from its own two cut-out photos. The outline of the front
 * is puffed up into two shells that meet at the edge, the sleeves are let down so they
 * hang, and the hem follows the shoulders a moment later when it turns.
 * All movement runs on springs, so a new target never makes anything jump.
 */
import { buildShape, OUTLINE, SHADOW, type Outline, type ShirtShape } from "@/lib/clothesShape";

export type RailPiece = { key: string; front: string; back: string };
export type RailState = { active: number; open: number };

const SIDE = 1.43; // resting angle, almost edge-on to the viewer
const EYE = 3600; // camera distance in px
const HANG = 0.165; // rail to collar, as a share of the shirt height

const VERTEX = `
attribute vec3 position; attribute vec3 normal; attribute vec2 uv;
uniform vec2 stage; uniform vec3 origin; uniform float size; uniform vec2 turn; uniform float sway;
varying vec2 vUv; varying float light;
void main() {
  float down = clamp(position.y, 0.0, 1.2);
  float angle = mix(turn.x, turn.y, down * down * 0.8);
  float c = cos(angle), s = sin(angle);
  vec3 p = vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s);
  vec3 n = vec3(normal.x * c + normal.z * s, normal.y, normal.z * c - normal.x * s);
  p.x += sway * down * down;
  p = p * size + origin;
  float w = 1.0 - p.z / ${EYE}.0;
  vec2 centre = stage * 0.5;
  gl_Position = vec4((p.x - centre.x) / centre.x, (centre.y - p.y) / centre.y, -p.z / ${EYE}.0, w);
  light = 0.66 + 0.36 * clamp(dot(normalize(n), normalize(vec3(-0.22, -0.3, 1.0))) * 1.03, 0.0, 1.0);
  vUv = uv;
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D photo; uniform float opacity; uniform float shadow;
varying vec2 vUv; varying float light;
void main() {
  vec4 colour = texture2D(photo, vUv);
  if (shadow > 0.0) { gl_FragColor = vec4(0.06, 0.055, 0.05, 1.0) * colour.a * shadow * opacity; return; }
  gl_FragColor = vec4(colour.rgb / max(colour.a, 0.01) * light, 1.0) * opacity;
}`;

type Mesh = { vertices: WebGLBuffer; count: number; photo: WebGLTexture };
type Shirt = { front: Mesh; back: Mesh; shade: Mesh; half: number };
type Body = { x: number; vx: number; y: number; vy: number; size: number; vs: number; top: number; vTop: number; hem: number; vHem: number; opacity: number };

const photoUrl = (src: string, width: number) =>
  src.startsWith("/") || src.startsWith("https://res.cloudinary.com/") ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Photo did not load: ${src}`));
    image.src = src;
  });
}

// The photo at a small fixed size, to read its outline from.
function readPixels(image: HTMLImageElement | HTMLCanvasElement): Outline {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = OUTLINE;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, OUTLINE, OUTLINE);
  return { pixels: context.getImageData(0, 0, OUTLINE, OUTLINE).data, aspect: image.width / image.height };
}

// Shapes are worked out in the background, or here if the browser cannot do that.
function shapeMaker() {
  type Input = Parameters<typeof buildShape>;
  const waiting = new Map<number, { input: Input; done: (shape: ShirtShape) => void }>();
  let worker: Worker | null = null, next = 0;
  const finish = () => {
    worker?.terminate(); worker = null;
    waiting.forEach(({ input, done }) => done(buildShape(...input)));
    waiting.clear();
  };
  try {
    worker = new Worker(new URL("./clothesShape.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<{ id: number; shape: ShirtShape }>) => { waiting.get(data.id)?.done(data.shape); waiting.delete(data.id); };
    worker.onerror = finish;
  } catch { worker = null; }
  return {
    make: (...input: Input) => new Promise<ShirtShape>((done) => {
      if (!worker) { done(buildShape(...input)); return; }
      const id = next++;
      waiting.set(id, { input, done });
      worker.postMessage({ id, input });
    }),
    close: () => worker?.terminate(),
  };
}

// Waits for a quiet moment. Safari has no requestIdleCallback.
const pause = () => new Promise<void>((resolve) => { if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 250 }); else setTimeout(resolve, 16); });

function drawHanger() {
  const canvas = document.createElement("canvas");
  canvas.width = 300; canvas.height = 300;
  const c = canvas.getContext("2d")!;
  c.lineCap = "round";
  const steel = c.createLinearGradient(100, 0, 200, 0);
  steel.addColorStop(0, "#77756f"); steel.addColorStop(0.45, "#f2f1ee"); steel.addColorStop(1, "#6b6963");
  c.strokeStyle = steel; c.lineWidth = 9;
  c.beginPath(); c.arc(150, 58, 40, Math.PI * 1.06, Math.PI * 2.42); c.quadraticCurveTo(150, 112, 150, 176); c.stroke();
  const wood = c.createLinearGradient(0, 160, 0, 300);
  wood.addColorStop(0, "#8a5a3a"); wood.addColorStop(0.5, "#6a3f26"); wood.addColorStop(1, "#4c2b19");
  c.fillStyle = wood;
  c.beginPath(); c.moveTo(118, 166); c.quadraticCurveTo(150, 152, 182, 166); c.lineTo(262, 292); c.lineTo(38, 292); c.closePath(); c.fill();
  c.strokeStyle = "rgba(255,226,196,.35)"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(121, 170); c.quadraticCurveTo(150, 157, 179, 170); c.stroke();
  return canvas;
}

export class ClothesRail {
  state: RailState = { active: -1, open: -1 };
  spin = 0; // extra turn while someone drags the open shirt
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private shirts: Shirt[] = [];
  private hanger!: Mesh;
  private bodies: Body[] = [];
  private frame = 0;
  private last = 0;
  private visible = false;
  private width = 0;
  private height = 0;
  private still = false;
  private gone = false;

  constructor(private canvas: HTMLCanvasElement, private pieces: RailPiece[], still: boolean) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error("WebGL is not available");
    this.gl = gl;
    this.still = still;
    this.program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(this.program, shader);
    }
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error("The rail could not be drawn");
  }

  async load() {
    const width = window.innerWidth < 760 ? 640 : 1200;
    const photos = new Map<string, Promise<HTMLImageElement>>();
    const get = (src: string) => {
      if (!photos.has(src)) photos.set(src, loadImage(photoUrl(src, width)));
      return photos.get(src)!;
    };
    const shapes = shapeMaker();
    try {
      const hanger = drawHanger();
      const hangerShape = shapes.make(readPixels(hanger), null, 0.05, 0);
      const built = new Map<string, Promise<Shirt | null>>();
      const build = async (piece: RailPiece): Promise<Shirt | null> => {
        const [front, back] = await Promise.all([get(piece.front), get(piece.back)]);
        // One small step at a time, so the page can move in between.
        await pause();
        const frontPixels = readPixels(front);
        await pause();
        const shape = await shapes.make(frontPixels, readPixels(back), 0.05, 0.23);
        await pause(); if (this.gone) return null;
        const frontPhoto = this.texture(front);
        await pause(); if (this.gone) return null;
        const backPhoto = this.texture(back);
        await pause(); if (this.gone) return null;
        return { front: this.mesh(shape.front, frontPhoto), back: this.mesh(shape.back!, backPhoto), shade: this.shade(shape.shadow), half: shape.half };
      };
      for (const piece of this.pieces) {
        const id = piece.front + piece.back;
        if (!built.has(id)) built.set(id, build(piece));
      }
      const ready = await Promise.all(this.pieces.map((piece) => built.get(piece.front + piece.back)!));
      const hangerCorners = (await hangerShape).front;
      if (this.gone) return;
      this.hanger = this.mesh(hangerCorners, this.texture(hanger));
      this.shirts = ready.filter((shirt) => shirt !== null);
    } finally { shapes.close(); }
  }

  private texture(source: TexImageSource) {
    const { gl } = this;
    const texture = gl.createTexture()!;
    // WebGL 1 only makes smaller copies of square power-of-two pictures.
    const canvas = document.createElement("canvas");
    const size = (source as HTMLImageElement).width > 600 ? (window.innerWidth < 760 ? 512 : 1024) : (source as HTMLImageElement).width > 64 ? 256 : 64;
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    const picture = source as CanvasImageSource;
    // Spread the colour a little past the edge, so no white shows along the outline.
    if (size > 64) for (const reach of [size / 40, size / 120]) for (let a = 0; a < 8; a++) {
      context.drawImage(picture, Math.cos((a * Math.PI) / 4) * reach, Math.sin((a * Math.PI) / 4) * reach, size, size);
    }
    context.drawImage(picture, 0, 0, size, size);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return texture;
  }

  private shade(shadow: Uint8ClampedArray<ArrayBuffer>) {
    const soft = document.createElement("canvas");
    soft.width = soft.height = SHADOW;
    soft.getContext("2d")!.putImageData(new ImageData(shadow, SHADOW, SHADOW), 0, 0);
    const [l, r, t, b] = [-0.8, 0.8, -0.175, 1.425];
    const corner = (x: number, y: number) => [x, y, 0, 0, 0, 1, (x - l) / (r - l), (y - t) / (b - t)];
    return this.mesh(new Float32Array([corner(l, t), corner(r, t), corner(l, b), corner(r, t), corner(r, b), corner(l, b)].flat()), this.texture(soft));
  }

  private mesh(data: Float32Array, photo: WebGLTexture): Mesh {
    const { gl } = this;
    const vertices = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { vertices, count: data.length / 8, photo };
  }

  // Shirt height, rail height and rail ends for the current stage.
  private layout() {
    const { width: w, height: h } = this;
    const phone = w < 700;
    const size = Math.min(h * (phone ? 0.5 : 0.6), w * (phone ? 0.56 : 0.32));
    const rail = h * (phone ? 0.13 : 0.12);
    const span = Math.min(w * (phone ? 0.92 : 0.8), 1240);
    return { size, rail, left: (w - span) / 2 + size * 0.17, right: (w + span) / 2 - size * 0.17 };
  }

  /* Where every shirt wants to be. The one in front gets room, the rest close up. */
  private targets() {
    const { size, rail, left, right } = this.layout();
    const count = this.shirts.length, { active, open } = this.state;
    const slot = (i: number) => count < 2 ? (left + right) / 2 : left + (i * (right - left)) / (count - 1);
    const xs = this.shirts.map((_, i) => slot(i));
    if (active >= 0) {
      const half = this.shirts[active].half * size, room = half + size * 0.13, tight = size * 0.05;
      const before = active, after = count - 1 - active;
      const min = before ? left + room + (before - 1) * tight : left + half - size * 0.13;
      const max = after ? right - room - (after - 1) * tight : right - half + size * 0.13;
      const x = min > max ? (min + max) / 2 : Math.min(max, Math.max(min, slot(active)));
      const endLeft = Math.min(slot(active - 1), x - room), endRight = Math.max(slot(active + 1), x + room);
      for (let i = 0; i < before; i++) xs[i] = before > 1 ? left + (i * (endLeft - left)) / (before - 1) : endLeft;
      for (let i = 0; i < after; i++) xs[count - 1 - i] = after > 1 ? right - (i * (right - endRight)) / (after - 1) : endRight;
      xs[active] = x;
    }
    return this.shirts.map((_, i) => {
      const large = Math.min(this.height * 0.7, size * 1.3, (this.width * 0.45) / this.shirts[i].half);
      if (i === open) return { x: this.width / 2, y: this.height * 0.055, size: large, turn: this.spin, opacity: 1 };
      return { x: xs[i], y: rail, size, turn: i === active && open < 0 ? 0 : SIDE, opacity: open >= 0 ? 0.05 : 1 };
    });
  }

  /* Which shirt a pointer is on. The one in front keeps it until the pointer has left it. */
  pick(x: number) {
    if (!this.shirts.length) return -1;
    const { size } = this.layout(), all = this.targets(), { active } = this.state;
    if (active >= 0 && Math.abs(x - all[active].x) < this.shirts[active].half * size * 0.92) return active;
    let best = -1, near = size * 0.6;
    all.forEach((target, i) => { const away = Math.abs(x - target.x); if (i !== active && away < near) { near = away; best = i; } });
    return best;
  }

  isOnOpen(x: number, y: number) {
    const { open } = this.state;
    if (open < 0) return false;
    const target = this.targets()[open];
    return Math.abs(x - target.x) < this.shirts[open].half * target.size && y < target.y + target.size * 1.25;
  }

  start() {
    const { left, rail, size } = this.layout();
    this.bodies = this.shirts.map((_, i) => ({ x: left + i * size * 0.035, vx: 0, y: rail, vy: 0, size, vs: 0, top: SIDE, vTop: 0, hem: SIDE, vHem: 0, opacity: 0 }));
    if (this.still) this.settle();
  }

  private settle() {
    this.targets().forEach((t, i) => {
      if (this.bodies[i]) this.bodies[i] = { x: t.x, vx: 0, y: t.y, vy: 0, size: t.size, vs: 0, top: t.turn, vTop: 0, hem: t.turn, vHem: 0, opacity: t.opacity };
    });
  }

  resize(width: number, height: number) {
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.5 : 2);
    const first = !this.width;
    this.width = width; this.height = height;
    this.canvas.width = Math.round(width * ratio); this.canvas.height = Math.round(height * ratio);
    if (!first) this.settle();
    this.wake();
  }

  show(visible: boolean) { this.visible = visible; if (visible) this.wake(); }

  set(state: RailState) {
    if (state.open !== this.state.open) this.spin = 0;
    this.state = state;
    if (this.still) this.settle();
    this.wake();
  }

  // Draws until everything has come to rest, then stops using the device.
  wake() {
    if (this.frame || !this.visible || !this.bodies.length || this.gone) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min((now - this.last) / 1000, 1 / 20);
      this.last = now;
      const moving = this.step(elapsed);
      this.draw();
      this.frame = moving && this.visible ? requestAnimationFrame(tick) : 0;
    };
    this.frame = requestAnimationFrame(tick);
  }

  private step(elapsed: number) {
    const targets = this.targets();
    let moving = false;
    const parts = Math.max(1, Math.ceil(elapsed * 120)), dt = elapsed / parts;
    this.bodies.forEach((b, i) => {
      const t = targets[i];
      for (let k = 0; k < parts; k++) {
        b.vx += ((t.x - b.x) * 74 - b.vx * 15.5) * dt; b.x += b.vx * dt;
        b.vy += ((t.y - b.y) * 74 - b.vy * 15.5) * dt; b.y += b.vy * dt;
        b.vs += ((t.size - b.size) * 74 - b.vs * 15.5) * dt; b.size += b.vs * dt;
        b.vTop += ((t.turn - b.top) * 62 - b.vTop * 13) * dt; b.top += b.vTop * dt;
        b.vHem += ((b.top - b.hem) * 95 - b.vHem * 9) * dt; b.hem += b.vHem * dt;
        b.opacity += (t.opacity - b.opacity) * Math.min(1, dt * 7);
      }
      if (Math.abs(t.x - b.x) + Math.abs(b.vx) + Math.abs(t.y - b.y) + Math.abs(t.size - b.size) > 0.12 || Math.abs(t.turn - b.top) + Math.abs(b.top - b.hem) + Math.abs(b.vHem) > 0.002 || Math.abs(t.opacity - b.opacity) > 0.004) moving = true;
    });
    return moving;
  }

  private draw() {
    const { gl, program, canvas } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = { origin: at("origin"), size: at("size"), turn: at("turn"), sway: at("sway"), opacity: at("opacity"), shadow: at("shadow") };
    gl.uniform2f(at("stage"), this.width, this.height);
    const paint = (mesh: Mesh) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertices);
      (["position", "normal", "uv"] as const).forEach((name, i) => {
        const slot = gl.getAttribLocation(program, name);
        if (slot < 0) return;
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, i < 2 ? 3 : 2, gl.FLOAT, false, 32, i * 12);
      });
      gl.bindTexture(gl.TEXTURE_2D, mesh.photo);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    };

    // Soft shadows on the wall first, then the shirts from faint to solid.
    gl.disable(gl.DEPTH_TEST);
    this.bodies.forEach((b, i) => {
      gl.uniform3f(uniforms.origin, b.x + b.size * 0.035, b.y + b.size * (HANG + 0.045), -40);
      gl.uniform1f(uniforms.size, b.size * 1.02);
      const wide = Math.acos(Math.max(0.24, Math.abs(Math.cos(b.top))));
      gl.uniform2f(uniforms.turn, wide, wide);
      gl.uniform1f(uniforms.sway, 0);
      gl.uniform1f(uniforms.opacity, b.opacity);
      gl.uniform1f(uniforms.shadow, 0.26);
      paint(this.shirts[i].shade);
    });
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.uniform1f(uniforms.shadow, 0);
    const order = this.bodies.map((_, i) => i).sort((a, b) => Number(a === this.state.open) - Number(b === this.state.open) || a - b);
    for (const i of order) {
      const b = this.bodies[i], shirt = this.shirts[i];
      if (b.opacity < 0.01) continue;
      if (i === this.state.open) gl.clear(gl.DEPTH_BUFFER_BIT); // always in front of the faded ones
      gl.uniform1f(uniforms.opacity, b.opacity);
      gl.uniform2f(uniforms.turn, b.top, b.top);
      gl.uniform1f(uniforms.sway, 0);
      const hook = b.size * 0.2;
      gl.uniform3f(uniforms.origin, b.x, b.y - hook * 0.09, 0);
      gl.uniform1f(uniforms.size, hook);
      paint(this.hanger);
      gl.uniform3f(uniforms.origin, b.x, b.y + b.size * HANG, 0);
      gl.uniform1f(uniforms.size, b.size);
      gl.uniform2f(uniforms.turn, b.top, b.hem);
      gl.uniform1f(uniforms.sway, Math.max(-0.12, Math.min(0.12, -b.vx * 0.00016)));
      const away = Math.cos(b.top) < 0;
      paint(away ? shirt.front : shirt.back);
      paint(away ? shirt.back : shirt.front);
    }
  }

  destroy() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    const { gl } = this;
    for (const mesh of new Set([this.hanger, ...this.shirts.flatMap((shirt) => [shirt.front, shirt.back, shirt.shade])])) {
      if (mesh) { gl.deleteBuffer(mesh.vertices); gl.deleteTexture(mesh.photo); }
    }
    gl.deleteProgram(this.program);
  }
}
