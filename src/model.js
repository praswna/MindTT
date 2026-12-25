// 서브와 리시브 기술. 결과는 정해 두지 않고 전부 physics.js 로 계산한다.
import { simulate, step, hitRacket, faceNormal, minimize, bounceTable, add, scale, unit, dot, cross, len, DT, R, RPM, TABLE } from './physics.js';

const D = Math.PI / 180;

// 둘 다 오른손잡이. 상대는 나를 마주 보므로 상대 포핸드는 x<0(내 왼쪽), 백핸드는 x>0 이다.
// 서브는 상대 백핸드 코너에서 넣는 포핸드 횡회전 서브. 라켓이 상대의 오른쪽에서 왼쪽으로 지나가
// 공은 내 왼쪽(백핸드 쪽)으로 휘고, 라켓에 그냥 대면 내 오른쪽으로 튄다.
// spin = 상대 라켓을 떠날 때 [상회전+, 횡, 드릴] rpm
export const SERVES = {
  back: { name: '하회전', spin: [-3000, 0, 0] },
  sideback: { name: '횡하회전', spin: [-2100, -2100, 600] },
  knuckle: { name: '너클', spin: [-900, 0, 0] },
  sidetop: { name: '횡상회전', spin: [1500, -2100, 600] },
  top: { name: '상회전', spin: [2400, 0, 0] },
};
const LENGTH = {
  short: { from: [0.4, 0.16, -1.45], b1: -0.62, b2: [0.05, 0.5] },
  long: { from: [0.4, 0.16, -1.5], b1: -1.0, b2: [0.05, 1.08] },
};

const cache = new Map();
const memo = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };

export const serve = (id, length) => memo(`s/${id}/${length}`, () => {
  const L = LENGTH[length], w = scale(SERVES[id].spin, RPM);
  // 미지수: 처음 속도 3개, 타구 높이, 첫 바운드 위치. 네트 위 여유는 약 3cm 를 노린다.
  const start = (x) => ({ p: [L.from[0], x[3], L.from[2]], v: x.slice(0, 3), w });
  const cost = (x) => {
    const { pts, events } = simulate(start(x), { net: false, tMax: 1.6, stop: (e) => e.length >= 2 });
    const [a, b] = events;
    if (a?.type !== 'bounce' || a.p[2] > 0) return 1e3 + len(x);
    const c = (pts.find((q) => q.p[2] >= 0)?.p[1] ?? 0) - TABLE.net - R;
    return ((a.p[2] - L.b1) * 4) ** 2 + ((c - 0.03) * (c < 0.03 ? 100 : 25)) ** 2 + ((x[3] - L.from[1]) * 6) ** 2
      + (b ? ((b.p[2] - L.b2[1]) * 20) ** 2 + ((b.p[0] - L.b2[0]) * 20) ** 2 : 400);
  };
  const starts = [[0.2, -1, 3], [0.2, -0.3, 4], [0.3, -1.5, 5], [0.3, 0.3, 3]];
  const best = starts.map((s) => minimize(cost, [...s, L.from[1]], [0.3, 0.5, 0.8, 0.05], 300)).sort((a, b) => a.cost - b.cost)[0];
  const sim = simulate(start(best.x), { tMax: 2 });
  const bounces = sim.events.filter((e) => e.type === 'bounce');
  const i2 = bounces[1].i;
  let apex = i2;
  while (sim.pts[apex + 1]?.v[1] > 0) apex++;
  return { ...sim, cost: best.cost, i2, apex };
});

// at: 바운드(0)~정점(1) 기준 타구 시점. target: 노리는 낙하점 [x, z].
// hand: 오른손잡이가 가운데로 온 공을 받는 면 (B 백핸드, F 포핸드).
// swing: [속도 m/s, 위쪽 각도°, 왼쪽 각도°], clear: 네트 위 여유(m)
export const STROKES = {
  stop: {
    name: '스톱', hand: 'B', at: 0.5, target: [0.05, -0.36], clear: 0.05, swing: [0.5, -15, 0], len: ['short'],
    what: '바운드 직후 힘을 빼고 받아, 상대 테이블에서 두 번 튈 만큼 짧게 놓는다.',
    key: '밀지 말고 공의 힘을 죽인다. 늦으면 길어진다.',
  },
  push: {
    name: '보스커트', hand: 'B', at: 0.8, target: [-0.3, -1.12], clear: 0.07, swing: [3.2, -22, 0], len: ['short', 'long'],
    what: '라켓을 열고 공 아래쪽을 앞으로 깎아, 하회전을 실어 길게 보낸다.',
    key: '깊게 보내야 한다. 어중간하게 길면 바로 드라이브를 맞는다.',
  },
  sidepush: {
    name: '횡보스커트', hand: 'B', at: 0.8, target: [-0.45, -1.05], clear: 0.07, swing: [4.4, -10, 60], follow: true, len: ['short'],
    what: '공 아래를 옆으로 쓸듯이 깎아, 횡회전을 섞어 바깥으로 휘게 한다.',
    key: '보스커트와 준비 동작이 같아 상대가 늦게 알아챈다.',
  },
  half: {
    name: '하프발리', hand: 'B', at: 0.26, target: [0.35, -0.95], clear: 0.07, swing: [1.6, 12, 0], len: ['short', 'long'],
    what: '튀어 오르는 순간 바로 대어, 상대가 준비하기 전에 돌려준다.',
    key: '타이밍이 전부다. 스윙은 거의 없이 면만 만든다.',
  },
  flick: {
    name: '플릭', hand: 'F', at: 1, target: [0.4, -1.08], clear: 0.07, swing: [5, 38, 0], len: ['short'],
    what: '테이블 위 정점에서 손목으로 공을 들어 올리며 앞으로 때린다.',
    key: '하회전이 강할수록 앞보다 위로 더 긁는다.',
  },
  chiquita: {
    name: '치키타', hand: 'B', at: 0.95, target: [0.4, -1.05], clear: 0.09, swing: [6.5, 38, -48], len: ['short'],
    what: '백핸드로 공 옆면을 감아, 상회전과 횡회전을 함께 건다.',
    key: '공 뒤가 아니라 옆을 문지르면 상대 회전의 영향이 줄어든다.',
  },
  block: {
    name: '블록', hand: 'B', at: 0.6, target: [-0.2, -0.95], clear: 0.08, swing: [0.6, 0, 0], len: ['long'],
    what: '스윙 없이 면을 맞춰, 공의 힘으로 돌려보낸다.',
    key: '상회전이 셀수록 라켓을 더 덮는다.',
  },
  loop: {
    name: '루프드라이브', hand: 'F', at: 1.35, target: [-0.3, -1.05], clear: 0.2, swing: [8.5, 62, 12], len: ['long'],
    what: '공을 아래에서 위로 얇게 끌어 올려, 느리지만 상회전이 아주 많은 공을 보낸다.',
    key: '하회전 공을 드라이브할 때의 기본. 때리지 말고 긁는다.',
  },
  drive: {
    name: '드라이브', hand: 'F', at: 1.1, target: [-0.3, -1.1], clear: 0.1, swing: [9, 32, 12], len: ['long'],
    what: '앞으로 치면서 상회전을 걸어, 빠르고 테이블에서 뻗는 공을 보낸다.',
    key: '회전이 적거나 상회전인 긴 공에 가장 좋다.',
  },
};

const swingVec = (s, up, side) => [-s * Math.sin(side) * Math.cos(up), s * Math.sin(up), -s * Math.cos(side) * Math.cos(up)];
const fly = (ball, x, side, opt) => simulate(hitRacket(ball, faceNormal(x[0], x[1]), swingVec(x[2], x[3], side)), opt);

// 기술의 스윙 특성은 지키면서, 목표 지점에 떨어지는 라켓 각도·스윙을 찾는다.
function solve(ball, st) {
  // 횡보스커트는 공이 도는 쪽으로 쓸어야 면이 무리하게 돌아가지 않는다
  const m = st.follow && ball.w[1] > 50 ? -1 : 1, target = [st.target[0] * m, st.target[1]];
  const [s0, up0, side0] = [st.swing[0], st.swing[1] * D, st.swing[2] * D * m];
  const cost = (x) => {
    if (Math.abs(x[0]) > 1.45 || Math.abs(x[1]) > 1.2 || x[2] < 0) return 1e4 + 100 * len(x.slice(0, 3));
    let cy = null, prev = ball.p, land = null, b = hitRacket(ball, faceNormal(x[0], x[1]), swingVec(x[2], x[3], side0));
    for (let i = 0; i < 300; i++) {
      b = step(b, DT * 5);
      if (cy === null && prev[2] > 0 && b.p[2] <= 0) cy = b.p[1];
      prev = b.p;
      if (b.p[1] <= R && b.v[1] < 0) { land = b.p; break; }
    }
    land ??= b.p;
    const c = cy === null ? -0.3 - Math.max(0, land[2]) : cy - TABLE.net - R;
    return ((land[2] - target[1]) / 0.08) ** 2 + ((land[0] - target[0]) / 0.1) ** 2
      + ((c - st.clear) / (c < st.clear ? 0.02 : 0.05)) ** 2
      + ((x[2] - s0) / (0.2 + 0.25 * s0)) ** 2 + ((x[3] - up0) / (18 * D)) ** 2;
  };
  // 횡회전이 튀는 반대쪽으로 면을 돌린 곳에서 시작하고, 한 번 더 다듬는다
  const yaw = ball.w[1] * 0.002, size = [0.25, 0.2, 0.3 + s0 * 0.2, 0.2];
  const best = [-0.2, 0.7].map((p) => minimize(cost, [p, yaw, s0, up0], size, 160)).sort((a, b) => a.cost - b.cost)[0];
  return [1, 2].reduce((q) => minimize(cost, q.x, size.map((v) => -v / 2), 140), best).x.concat(side0);
}

export function judge(sim) {
  const ev = sim.events, first = ev[0];
  const nb = ev.filter((e) => e.type === 'bounce' && e.p[2] < 0);
  let cross = null;
  for (const q of sim.pts) if (q.p[2] <= 0) { cross = q.p[1] - TABLE.net - R; break; }
  if (first?.type === 'net') return { ok: false, why: 'net', text: '네트에 걸림', cross };
  if (first?.type === 'bounce' && first.p[2] > 0) return { ok: false, why: 'own', text: '네트를 못 넘음', cross };
  if (first?.type !== 'bounce') return { ok: false, why: 'out', text: '테이블을 벗어남', cross };
  return { ok: true, why: 'in', land: first, short: nb.length > 1, high: cross > 0.25, text: '성공', cross };
}

// 판독(read)한 회전에 맞춰 라켓을 준비하고, 실제 공을 그 라켓으로 친다.
export function receive(id, length, strokeId, { read = id, tilt = 0 } = {}) {
  const inc = serve(id, length), st = STROKES[strokeId];
  const ic = Math.min(inc.pts.length - 1, contactIndex(inc, st.at));
  const ball = inc.pts[ic];
  const x = memo(`r/${id}/${length}/${strokeId}/${read}`, () => {
    const other = serve(read, length);
    const w = read === id ? ball.w : other.pts[Math.min(other.pts.length - 1, contactIndex(other, st.at))].w;
    return solve({ ...ball, w }, st);
  });
  const side = x[4];
  const y = [x[0] + tilt * D, x[1], x[2], x[3]];
  const out = fly(ball, y, side, { tMax: 1.8 });
  return { inc, ic, ball, out, pitch: y[0] / D, n: faceNormal(y[0], y[1]), swing: swingVec(y[2], y[3], side), speed: y[2], result: judge(out) };
}
function contactIndex(inc, at) {
  let i = Math.round(inc.i2 + (inc.apex - inc.i2) * at);
  while (i < inc.apex && inc.pts[i].p[1] < 0.055) i++;
  return i;
}

// 라켓 각도가 몇 도까지 틀려도 제대로 들어가는가 [닫는 쪽, 여는 쪽]
export const margin = (id, length, strokeId) => memo(`m/${id}/${length}/${strokeId}`, () => {
  // 들어가더라도 높이 뜨면 실패로 본다. 스톱은 두 번 튈 만큼 짧아야 한다.
  const ok = (t) => {
    const q = receive(id, length, strokeId, { tilt: t }).result;
    return q.ok && !q.high && (strokeId !== 'stop' || q.short);
  };
  if (!ok(0)) return [0, 0];
  let a = 0, b = 0;
  while (a < 15 && ok(-a - 1)) a++;
  while (b < 15 && ok(b + 1)) b++;
  return [a, b];
});

// 회전 읽기: 진행 방향 기준 상(+)/하(-), 횡, 드릴 성분 (rpm)
export function describe(b) {
  const f = unit([b.v[0], 0, b.v[2]]);
  const right = cross([0, 1, 0], f); // 이 축 둘레 + 회전이 상회전
  const top = dot(b.w, right) / RPM, side = b.w[1] / RPM, drill = dot(b.w, f) / RPM;
  const total = len(b.w) / RPM;
  const T = Math.abs(top), S = Math.abs(side);
  let kind = 'none', name = '거의 무회전';
  if (total > 600) {
    if (S > T * 1.7) [kind, name] = ['side', '횡회전'];
    else if (S > T * 0.45) [kind, name] = top > 0 ? ['sidetop', '횡상회전'] : ['sideback', '횡하회전'];
    else [kind, name] = top > 0 ? ['top', '상회전'] : ['back', '하회전'];
    if (Math.abs(drill) > Math.max(T, S) * 1.2) [kind, name] = ['drill', '드릴회전'];
  }
  return { kind, name, total, top, side, drill, kmh: len(b.v) * 3.6 };
}

// 회전 실험: 같은 공이 회전만 다를 때
export const LAB = {
  top: { name: '상회전', axis: [1, 0, 0] },
  none: { name: '무회전', axis: [0, 0, 0] },
  back: { name: '하회전', axis: [-1, 0, 0] },
  side: { name: '횡회전', axis: [0, -1, 0] },
  drill: { name: '드릴회전', axis: [0, 0, 1] },
};
export function lab(surface, kind, rpm) {
  const w = scale(LAB[kind].axis, rpm * RPM);
  const hit = surface === 'table'
    ? { p: [0, R + 1e-6, 0.45], v: [0, -2.8, 1.8], w }
    : { p: [0, 0.2, 1.25], v: [0, 0.2, 5], w };
  const before = [hit];
  let b = hit;
  for (let i = 0; i < (surface === 'table' ? 230 : 190); i++) before.push(b = step(b, -DT));
  before.reverse();
  const n = [0, 0, -1];
  const after = surface === 'table' ? bounceTable(hit) : hitRacket(hit, n, [0, 0, 0]);
  const out = simulate(after, { tMax: surface === 'table' ? 0.5 : 1.1, stop: (e) => e.length > 1 });
  return { before, hit, out, n };
}
