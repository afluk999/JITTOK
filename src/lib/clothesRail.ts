/*
 * The clothes rail in the New drop section, drawn with plain WebGL.
 *
 * Every shirt is built from its own two cut-out photos. The outline of the front
 * is puffed up into two shells that meet at the edge, the sleeves are let down so they
 * hang, and the hem follows the shoulders a moment later when it turns.
 * All movement runs on springs, so a new target never makes anything jump.
 */
export type RailPiece = { key: string; front: string; back: string };
export type RailState = { active: number; open: number };

const GRID = 84;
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

// Reads the outline of a cut-out photo on a small grid.
function readOutline(image: CanvasImageSource) {
  const n = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, n, n);
  const data = context.getImageData(0, 0, n, n).data;
  let left = n, right = 0, top = n, bottom = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[(y * n + x) * 4 + 3] > 100) {
    left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  if (right <= left) { left = top = 0; right = bottom = n; }
  const inside = (u: number, v: number) => {
    const x = Math.floor((left + u * (right - left)) * 0.99999), y = Math.floor((top + v * (bottom - top)) * 0.99999);
    return x >= 0 && y >= 0 && x < n && y < n && data[(y * n + x) * 4 + 3] > 100;
  };
  return { box: [left / n, top / n, (right - left) / n, (bottom - top) / n], inside };
}

type Shape = { points: Float32Array; uvs: Float32Array; triangles: number[]; half: number };

/* The front shell of a shirt. Sizes are shares of its height; y runs down from the rail. */
function shapeOf(image: HTMLImageElement | HTMLCanvasElement, puff: number, hang: number): Shape {
  const { box, inside } = readOutline(image);
  const aspect = (box[2] * image.width) / (box[3] * image.height);
  const n = GRID, stride = n + 1, total = stride * stride;

  // Grid points just outside the cloth are pulled onto its edge, so the outline is smooth.
  const uvs = new Float32Array(total * 2);
  const kind = new Uint8Array(total); // 0 outside, 1 on the edge, 2 inside
  for (let k = 0; k < total; k++) {
    const u = (k % stride) / n, v = Math.floor(k / stride) / n;
    uvs[k * 2] = u; uvs[k * 2 + 1] = v;
    if (inside(u, v)) kind[k] = 2;
  }
  for (let k = 0; k < total; k++) {
    if (kind[k]) continue;
    const i = k % stride, j = (k - i) / stride;
    let best = Infinity;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a > n || b > n || kind[b * stride + a] !== 2) continue;
      let far = 1, close = 0; // from the inside point out to this one
      for (let step = 0; step < 7; step++) {
        const middle = (far + close) / 2;
        if (inside((a - di * middle) / n, (b - dj * middle) / n)) close = middle; else far = middle;
      }
      const away = (1 - close) * Math.hypot(di, dj);
      if (away < best) { best = away; kind[k] = 1; uvs[k * 2] = (a - di * close) / n; uvs[k * 2 + 1] = (b - dj * close) / n; }
    }
  }

  // How far in from the edge the cloth keeps rising. The hem is open, so it stays wide there.
  const reach = 0.12;
  const depth = new Float32Array(total);
  let filled = 0;
  for (let k = 0; k < total; k++) {
    if (kind[k] !== 2) continue;
    filled++;
    const u = uvs[k * 2], v = uvs[k * 2 + 1];
    let near = reach;
    for (let a = 0; a < 20; a++) {
      const dx = Math.cos((a * Math.PI) / 10), dy = Math.sin((a * Math.PI) / 10);
      for (let d = 0.005; d < near; d += 0.005) if (!inside(u + (dx * d) / aspect, v + (dy > 0.3 ? dy * 0.4 : dy) * d)) { near = d; break; }
    }
    const t = 1 - near / reach;
    depth[k] = 1 - t * t;
  }
  // Even out the rise, so the cloth looks soft from the side.
  for (let pass = 0; pass < 3; pass++) {
    const old = depth.slice();
    for (let k = 0; k < total; k++) {
      const i = k % stride;
      if (kind[k] === 2 && i > 0 && i < n && k >= stride && k < total - stride) depth[k] = (old[k] * 2 + old[k - 1] + old[k + 1] + old[k - stride] + old[k + stride]) / 6;
    }
  }
  const plain = filled > 0.96 * total; // an ordinary photo, not a cut-out

  // Going up from the hem, the gap between body and sleeve closes at the armpit.
  const armpit = (side: number) => {
    const gaps: Array<{ v: number; x: number }> = [];
    for (let v = 0.97; v > 0.2; v -= 0.01) {
      let u = 0;
      while (u < 0.5 && inside(0.5 + side * u, v)) u += 0.003;
      const from = u;
      while (u < 0.5 && !inside(0.5 + side * u, v)) u += 0.003;
      if (from > 0.08 && u < 0.5) gaps.push({ v, x: ((from + u) / 2) * aspect });
      else if (gaps.length > 4 && gaps[gaps.length - 1].v - v > 0.05) break;
    }
    return gaps.length > 4 ? gaps : null;
  };
  const arms = plain || !hang ? [null, null] : [armpit(-1), armpit(1)];

  const points = new Float32Array(total * 3);
  let half = 0;
  for (let k = 0; k < total; k++) {
    let x = (uvs[k * 2] - 0.5) * aspect, y = uvs[k * 2 + 1];
    let z = depth[k] * (plain ? 0.012 : puff * (0.72 + 0.4 * y));
    if (!plain && hang > 0) z += depth[k] * 0.006 * Math.sin(x * 26) * y;
    const gaps = arms[x < 0 ? 0 : 1];
    if (gaps) {
      // Let the sleeve swing down from just above the armpit. The body stays as it is.
      const side = Math.sign(x) || 1, out = Math.abs(x), pit = gaps[gaps.length - 1];
      let w: number;
      if (y >= pit.v) w = out > gaps.reduce((a, b) => (Math.abs(b.v - y) < Math.abs(a.v - y) ? b : a)).x ? 1 : 0;
      else {
        const soft = Math.min(0.14, 0.04 + 0.4 * (pit.v - y));
        w = Math.min(1, Math.max(0, (out - pit.x + soft) / (2 * soft)));
        w = w * w * (3 - 2 * w);
      }
      const angle = hang * w, dx = out - pit.x, dy = y - pit.v * 0.66;
      x = side * (pit.x + dx * Math.cos(angle) - dy * Math.sin(angle));
      y = pit.v * 0.66 + dx * Math.sin(angle) + dy * Math.cos(angle);
    }
    if (kind[k]) half = Math.max(half, Math.abs(x));
    points.set([x, y, z], k * 3);
    uvs[k * 2] = box[0] + uvs[k * 2] * box[2]; uvs[k * 2 + 1] = box[1] + uvs[k * 2 + 1] * box[3];
  }

  const triangles: number[] = [];
  // Two edge points can face each other over a gap, such as the one under the arm.
  const joined = (a: number, b: number) => {
    if (kind[a] !== 1 || kind[b] !== 1) return true;
    const u = ((uvs[a * 2] + uvs[b * 2]) / 2 - box[0]) / box[2], v = ((uvs[a * 2 + 1] + uvs[b * 2 + 1]) / 2 - box[1]) / box[3];
    const e = 0.3 / n;
    return inside(u, v) || inside(u - e, v) || inside(u + e, v) || inside(u, v - e) || inside(u, v + e);
  };
  const add = (a: number, b: number, c: number) => {
    if (kind[a] && kind[b] && kind[c] && joined(a, b) && joined(b, c) && joined(a, c)) triangles.push(a, b, c);
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1;
    // Cut each square along the diagonal that keeps the most cloth.
    if (kind[a] && kind[d] && (!kind[b] || !kind[c])) { add(a, b, d); add(a, d, c); } else { add(a, b, c); add(b, d, c); }
  }
  // Edges that belong to one triangle only make up the outline. Smooth along them.
  const uses = new Map<number, number>();
  for (let t = 0; t < triangles.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = triangles[t + e], b = triangles[t + ((e + 1) % 3)], key = Math.min(a, b) * total + Math.max(a, b);
    uses.set(key, (uses.get(key) ?? 0) + 1);
  }
  const beside = new Map<number, number[]>();
  uses.forEach((count, key) => {
    if (count !== 1) return;
    const a = Math.floor(key / total), b = key % total;
    beside.set(a, [...(beside.get(a) ?? []), b]); beside.set(b, [...(beside.get(b) ?? []), a]);
  });
  for (let pass = 0; pass < 6; pass++) {
    const old = points.slice();
    beside.forEach((next, k) => {
      if (next.length !== 2) return;
      for (const axis of [0, 1]) points[k * 3 + axis] = old[k * 3 + axis] * 0.5 + (old[next[0] * 3 + axis] + old[next[1] * 3 + axis]) * 0.25;
    });
  }
  // Sleeves first, body last, so both sides overlap the body in the same way.
  const order: number[] = [];
  for (let t = 0; t < triangles.length; t += 3) order.push(t);
  const outward = (t: number) => Math.abs(uvs[triangles[t] * 2] - box[0] - box[2] / 2);
  order.sort((a, b) => outward(b) - outward(a));
  return { points, uvs, triangles: order.flatMap((t) => triangles.slice(t, t + 3)), half };
}

/* Turns a shape into drawable corners. The back uses the same outline with its own photo. */
function corners(shape: Shape, backBox?: { front: number[]; back: number[] }) {
  const { points, uvs, triangles } = shape;
  const normals = new Float32Array(points.length);
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t] * 3, triangles[t + 1] * 3, triangles[t + 2] * 3];
    const ax = points[b] - points[a], ay = points[b + 1] - points[a + 1], az = points[b + 2] - points[a + 2];
    const bx = points[c] - points[a], by = points[c + 1] - points[a + 1], bz = points[c + 2] - points[a + 2];
    for (const k of [a, b, c]) { normals[k] += ay * bz - az * by; normals[k + 1] += az * bx - ax * bz; normals[k + 2] += ax * by - ay * bx; }
  }
  const out = new Float32Array(triangles.length * 8);
  triangles.forEach((k, at) => {
    let u = uvs[k * 2], v = uvs[k * 2 + 1];
    const f = backBox ? -1 : 1;
    if (backBox) {
      // Seen from behind the photo is the other way round.
      const { front, back } = backBox;
      u = back[0] + (1 - (u - front[0]) / front[2]) * back[2];
      v = back[1] + ((v - front[1]) / front[3]) * back[3];
    }
    out.set([points[k * 3], points[k * 3 + 1], f * points[k * 3 + 2], normals[k * 3], normals[k * 3 + 1], f * normals[k * 3 + 2], u, v], at * 8);
  });
  return out;
}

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
    const width = window.innerWidth < 760 ? 750 : 1080;
    const photos = new Map<string, Promise<HTMLImageElement>>();
    const get = (src: string) => {
      if (!photos.has(src)) photos.set(src, loadImage(photoUrl(src, width)));
      return photos.get(src)!;
    };
    const hanger = drawHanger();
    this.hanger = this.mesh(corners(shapeOf(hanger, 0.05, 0)), this.texture(hanger));
    const built = new Map<string, Shirt>();
    for (const piece of this.pieces) {
      const id = piece.front + piece.back;
      if (!built.has(id)) {
        const [front, back] = await Promise.all([get(piece.front), get(piece.back)]);
        if (this.gone) return;
        const shape = shapeOf(front, 0.05, 0.23);
        const boxes = { front: readOutline(front).box, back: readOutline(back).box };
        built.set(id, { front: this.mesh(corners(shape), this.texture(front)), back: this.mesh(corners(shape, boxes), this.texture(back)), shade: this.shade(shape), half: shape.half });
        // Building a shirt takes a few milliseconds. Let the page breathe in between.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      this.shirts.push(built.get(id)!);
    }
  }

  private texture(source: TexImageSource) {
    const { gl } = this;
    const texture = gl.createTexture()!;
    // WebGL 1 only makes smaller copies of square power-of-two pictures.
    const canvas = document.createElement("canvas");
    const size = (source as HTMLImageElement).width > 600 ? 1024 : (source as HTMLImageElement).width > 64 ? 256 : 64;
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

  /* A blurred outline of the hanging shirt, for the shadow on the wall. */
  private shade(shape: Shape) {
    const sharp = document.createElement("canvas"), soft = document.createElement("canvas");
    sharp.width = sharp.height = soft.width = soft.height = 64;
    const pen = sharp.getContext("2d")!, blur = soft.getContext("2d")!;
    const { points, triangles } = shape;
    const px = (k: number) => 32 + points[k * 3] * 40, py = (k: number) => 7 + points[k * 3 + 1] * 40;
    pen.lineWidth = 0.7;
    pen.beginPath();
    for (let t = 0; t < triangles.length; t += 3) {
      pen.moveTo(px(triangles[t]), py(triangles[t]));
      pen.lineTo(px(triangles[t + 1]), py(triangles[t + 1]));
      pen.lineTo(px(triangles[t + 2]), py(triangles[t + 2]));
      pen.closePath();
    }
    pen.fill(); pen.stroke();
    blur.globalCompositeOperation = "lighter";
    blur.globalAlpha = 1 / 25;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) blur.drawImage(sharp, dx, dy);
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
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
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
