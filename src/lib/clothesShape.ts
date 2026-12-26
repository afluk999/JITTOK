/*
 * Works out the shape of each shirt on the clothes rail from its cut-out photo.
 * This is a lot of arithmetic, so clothesShape.worker.ts runs it in the
 * background while the page keeps scrolling. Nothing here touches the page.
 */
export type Outline = { pixels: Uint8ClampedArray; aspect: number }; // the photo at OUTLINE x OUTLINE
export type ShirtShape = { front: Float32Array<ArrayBuffer>; back: Float32Array<ArrayBuffer> | null; shadow: Uint8ClampedArray<ArrayBuffer>; half: number };

export const OUTLINE = 512;
export const SHADOW = 64;
const GRID = 84;

// Reads the outline of a cut-out photo on a small grid.
function readOutline(data: Uint8ClampedArray) {
  const n = OUTLINE;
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

type Shape = { box: number[]; points: Float32Array; uvs: Float32Array; triangles: number[]; half: number };

/* The front shell of a shirt. Sizes are shares of its height; y runs down from the rail. */
function shapeOf(image: Outline, puff: number, hang: number): Shape {
  const { box, inside } = readOutline(image.pixels);
  const aspect = (box[2] / box[3]) * image.aspect;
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
  return { box, points, uvs, triangles: order.flatMap((t) => triangles.slice(t, t + 3)), half };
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

/* A blurred outline of the hanging shirt, for the shadow on the wall. */
function shadowOf({ points, triangles }: Shape) {
  const fine = 4, n = SHADOW * fine;
  const cover = new Float32Array(SHADOW * SHADOW), hit = new Uint8Array(n * n);
  const px = (k: number) => (32 + points[k * 3] * 40) * fine, py = (k: number) => (7 + points[k * 3 + 1] * 40) * fine;
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t], triangles[t + 1], triangles[t + 2]];
    const xs = [px(a), px(b), px(c)], ys = [py(a), py(b), py(c)];
    // The triangles are about as small as these squares, so covering the square around each is enough.
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(n - 1, Math.max(...ys)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(n - 1, Math.max(...xs)); x++) hit[y * n + x] = 1;
    }
  }
  hit.forEach((on, at) => { if (on) cover[Math.floor(at / n / fine) * SHADOW + Math.floor((at % n) / fine)] += 1 / (fine * fine); });
  const picture = new Uint8ClampedArray(SHADOW * SHADOW * 4);
  for (let y = 0; y < SHADOW; y++) for (let x = 0; x < SHADOW; x++) {
    let sum = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (x + dx >= 0 && x + dx < SHADOW && y + dy >= 0 && y + dy < SHADOW) sum += cover[(y + dy) * SHADOW + x + dx];
    }
    picture[(y * SHADOW + x) * 4 + 3] = (sum / 25) * 255;
  }
  return picture;
}

export function buildShape(front: Outline, back: Outline | null, puff: number, hang: number): ShirtShape {
  const shape = shapeOf(front, puff, hang);
  return {
    front: corners(shape), shadow: shadowOf(shape), half: shape.half,
    back: back && corners(shape, { front: shape.box, back: readOutline(back.pixels).box }),
  };
}
