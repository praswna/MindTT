// 탁구공 물리. 단위는 m, s, rad/s.
// 좌표: 받는 사람 기준 x=오른쪽, y=위(테이블 면이 0), z=내 쪽(+), 네트는 z=0.
// 받는 사람은 +z 끝에 서서 -z 를 바라본다.

export const TABLE = { halfL: 1.37, halfW: 0.7625, net: 0.1525, floor: -0.76 };
export const R = 0.02;
const G = 9.81;
const K_AIR = (0.5 * 1.2 * Math.PI * R * R) / 0.0027; // ½ρA/m
const CD = 0.4;
const TABLE_E = 0.89, TABLE_MU = 0.25; // 반발계수, 마찰계수
const RUBBER_E = 0.78, RUBBER_GRIP = 0.6, RUBBER_MU = 1.4; // 평면러버(민러버) 근사
export const DT = 0.001;
export const RPM = (2 * Math.PI) / 60;

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => scale(a, 1 / (len(a) || 1));

// 중력 + 공기저항 + 마그누스 힘(회전 때문에 휘는 힘)
function accel(v, w) {
  const s = len(v);
  const wxv = cross(w, v), m = len(wxv);
  let a = [-K_AIR * CD * s * v[0], -G - K_AIR * CD * s * v[1], -K_AIR * CD * s * v[2]];
  if (m > 1e-6) {
    const S = (R * m) / (s * s); // 진행방향에 수직인 회전만 유효
    a = add(a, wxv, (K_AIR * (S / (2 * S + 1)) * s * s) / m);
  }
  return a;
}

export function step(b, dt = DT) {
  const a = accel(b.v, b.w);
  const a2 = accel(add(b.v, a, dt / 2), b.w);
  return { p: add(add(b.p, b.v, dt), a, (dt * dt) / 2), v: add(b.v, a2, dt), w: b.w };
}

// 표면 n(공 쪽을 향하는 법선)에 부딪힘. grip: 미끄럼을 얼마나 되돌리는가, mu: 마찰 한계.
function collide(b, n, surfaceV, e, grip, mu) {
  const rel = add(b.v, surfaceV, -1);
  const vn = dot(rel, n);
  if (vn >= 0) return b;
  const slip = add(add(rel, n, -vn), cross(b.w, scale(n, -R)));
  const dn = -(1 + e) * vn;
  let k = grip;
  const s = len(slip);
  if (s * k > mu * dn) k = (mu * dn) / s;
  const dt = scale(slip, -k);
  // 속이 빈 공: I = ⅔mr²
  return { p: b.p, v: add(add(b.v, n, dn), dt), w: add(b.w, cross(n, dt), -1.5 / R) };
}
export const bounceTable = (b) => collide(b, [0, 1, 0], [0, 0, 0], TABLE_E, 0.4, TABLE_MU);

// 라켓: pitch>0 이면 면이 열림(위를 봄), yaw>0 이면 오른쪽을 봄
export const faceNormal = (pitch, yaw) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
export const hitRacket = (b, n, swing) => collide(b, n, swing, RUBBER_E, RUBBER_GRIP, RUBBER_MU);

// 바닥에 닿거나 stop(events) 가 참이 될 때까지 진행.
export function simulate(b0, { net = true, tMax = 2, stop } = {}) {
  let b = b0;
  const pts = [b], events = [];
  for (let i = 1; i * DT <= tMax; i++) {
    let c = step(b);
    if (net && b.p[2] * c.p[2] <= 0 && b.p[2] !== 0 && c.p[1] > 0 && c.p[1] < TABLE.net + R && Math.abs(c.p[0]) < 0.915) {
      events.push({ type: 'net', i, p: c.p });
      c = { p: [c.p[0], c.p[1], b.p[2]], v: [c.v[0] * 0.2, c.v[1] * 0.3, -c.v[2] * 0.08], w: scale(c.w, 0.2) };
    }
    if (b.p[1] > R && c.p[1] <= R && Math.abs(c.p[0]) <= TABLE.halfW && Math.abs(c.p[2]) <= TABLE.halfL) {
      c = bounceTable({ ...c, p: [c.p[0], R + 1e-6, c.p[2]] });
      events.push({ type: 'bounce', i, p: c.p });
    }
    pts.push(c);
    b = c;
    if (stop?.(events, b)) break;
    if (b.p[1] < TABLE.floor + R) { events.push({ type: 'floor', i, p: b.p }); break; }
  }
  return { pts, events };
}

// 작은 Nelder–Mead 최적화기
export function minimize(f, x0, size, iters = 200) {
  const n = x0.length;
  let s = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + size[j] : v)))].map((x) => [f(x), x]);
  for (let k = 0; k < iters; k++) {
    s.sort((a, b) => a[0] - b[0]);
    if (s[n][0] - s[0][0] < 1e-6) break;
    const c = x0.map((_, j) => s.slice(0, n).reduce((t, q) => t + q[1][j], 0) / n);
    const at = (t) => { const x = c.map((v, j) => v + t * (s[n][1][j] - v)); return [f(x), x]; };
    const r = at(-1);
    if (r[0] < s[0][0]) { const e = at(-2); s[n] = e[0] < r[0] ? e : r; }
    else if (r[0] < s[n - 1][0]) s[n] = r;
    else {
      const q = at(r[0] < s[n][0] ? -0.5 : 0.5);
      if (q[0] < Math.min(r[0], s[n][0])) s[n] = q;
      else s = s.map(([, x], i) => { const y = i ? x.map((v, j) => (v + s[0][1][j]) / 2) : x; return [f(y), y]; });
    }
  }
  s.sort((a, b) => a[0] - b[0]);
  return { x: s[0][1], cost: s[0][0] };
}
