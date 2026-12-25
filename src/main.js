import { createScene, COLORS } from './scene.js';
import { SERVES, STROKES, LAB, receive, margin, describe, lab } from './model.js';
import { add, scale } from './physics.js';

const $ = (id) => document.getElementById(id);
const LENGTHS = { short: '짧은 공', long: '긴 공' };
const SURFACES = { table: '테이블에 튈 때', racket: '세운 라켓에 댔을 때' };
const LAB_TEXT = {
  table: {
    top: ['앞으로 뻗는다', '바운드하면서 앞으로 밀려 나간다. 생각보다 빨리 오니 라켓을 덮고 일찍 맞힌다.'],
    none: ['그대로 튄다', '마찰 때문에 조금 느려질 뿐, 들어온 방향 그대로 나간다.'],
    back: ['멈칫한다', '바운드 뒤 앞으로 오는 힘이 죽는다. 공이 안 오므로 발을 넣어 다가간다.'],
    side: ['튀는 방향은 그대로, 공중에서 휜다', '팽이처럼 도는 회전은 테이블과 마찰이 거의 없다. 대신 날아가는 동안 옆으로 휜다.'],
    drill: ['옆으로 꺾인다', '총알처럼 도는 회전은 공중에서는 거의 안 휘다가, 바운드하는 순간 옆으로 꺾인다.'],
  },
  racket: {
    top: ['위로 튀어 오른다', '그대로 대면 높이 뜨거나 넘어간다. 라켓을 덮어서 눌러 준다.'],
    none: ['맞은 방향 그대로', '라켓이 향한 곳으로 간다. 회전이 있다고 착각하고 면을 바꾸면 실수한다.'],
    back: ['아래로 떨어진다', '그대로 대면 네트에 걸린다. 라켓을 열거나 위로 긁어 올린다.'],
    side: ['왼쪽으로 튄다', '이 공은 내 왼쪽으로 튀므로 라켓을 오른쪽으로 돌려 맞춘다. 반대 회전이면 반대로 튄다.'],
    drill: ['거의 영향이 없다', '세운 라켓에서는 제자리에서 도는 셈이다. 테이블에서 꺾일 때와 정반대다.'],
  },
};

const S = { tab: 'receive', serve: 'back', length: 'short', stroke: 'stop', read: '', tilt: 0, surface: 'racket', kind: 'back', rpm: 3000, view: 'free', slow: 0.2, playing: !matchMedia('(prefers-reduced-motion: reduce)').matches };
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ ...S }));

let view3d, clip, t = 0, job = 0;

const chips = (box, items, cur, pick, dot) => {
  box.innerHTML = Object.entries(items).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === cur}">${dot ? `<i class="dot" style="background:${COLORS[k]}"></i>` : ''}${v.name ?? v}</button>`).join('');
  box.onclick = (e) => { const b = e.target.closest('button'); if (b) { pick(b.dataset.k); $(box.id).querySelector(`[data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true }); } };
};
const available = () => Object.keys(STROKES).filter((k) => STROKES[k].len.includes(S.length));
const colorOf = (b) => COLORS[describe(b).kind];
const cm = (m) => Math.round(m * 100);
const rpm = (n) => (Math.round(n / 50) * 50).toLocaleString('ko-KR');

function drawStrokes() {
  $('strokes').innerHTML = available().map((k) => {
    const m = S.fits?.[k], w = m && m[0] + m[1];
    const word = !m ? '계산 중' : !w ? '무리' : w >= 16 ? '안전' : w >= 8 ? '보통' : '까다로움';
    return `<button data-k="${k}" aria-pressed="${k === S.stroke}"><span>${STROKES[k].name}</span><span class="bar"><i style="width:${m ? (w / 30) * 100 : 0}%"></i></span><span class="fit">${word}</span></button>`;
  }).join('');
}

// 왜 이렇게 됐는지 설명
function reason(r, readB) {
  const q = r.result, out = [];
  if (S.read && S.read !== S.serve) {
    const diff = describe(r.ball).top - describe(readB).top;
    if (diff > 300) out.push(`${SERVES[S.read].name}으로 읽고 라켓을 열었지만, 실제로는 하회전이 그만큼 없었다. 그래서 공이 뜬다.`);
    else if (diff < -300) out.push(`${SERVES[S.read].name}으로 읽고 라켓을 세웠지만, 실제로는 하회전이 더 많았다. 그래서 공이 아래로 떨어진다.`);
    else out.push('위아래 회전은 비슷해서 높이는 맞지만, 옆 회전을 잘못 읽어 방향이 어긋난다.');
  }
  if (S.tilt) out.push(`라켓을 ${Math.abs(S.tilt)}° 더 ${S.tilt > 0 ? '열었다' : '덮었다'}.`);
  if (q.ok && q.high) out.push('들어가긴 했지만 높이 떠서 상대가 바로 공격할 수 있다.');
  if (S.stroke === 'stop' && q.ok && !q.short) out.push('두 번 튀지 않고 길게 나와 스톱의 효과가 없다.');
  return out;
}

function updateReceive() {
  if (!available().includes(S.stroke)) S.stroke = available()[0];
  const opt = { read: S.read || S.serve, tilt: S.tilt };
  const r = receive(S.serve, S.length, S.stroke, opt), st = STROKES[S.stroke], q = r.result;
  const inB = describe(r.ball), outB = describe(r.out.pts[0]);
  clip = {
    a: r.inc.pts.slice(0, r.ic + 1), b: r.out.pts, n: r.n, swing: r.swing, hitP: r.ball.p,
    tracks: [
      { pts: r.inc.pts.slice(0, r.ic + 1), color: colorOf(r.ball), on: true, marks: r.inc.events.filter((e) => e.type === 'bounce' && e.i <= r.ic).map((e) => e.p) },
      { pts: r.out.pts, color: COLORS[outB.kind], on: true, label: st.name, id: S.stroke, at: (q.land ?? r.out.events[0]).p, marks: r.out.events.filter((e) => e.type === 'bounce').map((e) => e.p) },
    ],
  };
  const plain = !S.tilt && opt.read === S.serve;
  const good = q.ok && !(q.high) && !(S.stroke === 'stop' && !q.short);
  const why = reason(r, receive(opt.read, S.length, S.stroke).ball);
  const face = Math.round(r.pitch);
  $('result').innerHTML = `<h3 class="${good ? '' : 'bad'}">${good ? st.name + ' 성공' : q.ok ? '들어갔지만 위험' : q.text}</h3>
    ${why.map((x) => `<p>${x}</p>`).join('')}
    <dl><div><dt>받는 순간의 공</dt><dd>${inB.name} ${rpm(inB.total)} rpm</dd></div>
    <div><dt>내가 보낸 공</dt><dd>${outB.name} ${rpm(outB.total)} rpm</dd></div>
    <div><dt>라켓 면</dt><dd>${Math.abs(face) < 3 ? '거의 수직' : `${Math.abs(face)}° ${face > 0 ? '열기' : '덮기'}`}</dd></div>
    <div><dt>보낸 공 속도</dt><dd>${Math.round(outB.kmh)} km/h</dd></div>
    ${q.ok ? `<div><dt>네트 위 높이</dt><dd>${cm(q.cross)} cm</dd></div><div><dt>길이</dt><dd>${q.short ? '짧음, 두 번 튐' : '김, 한 번 튐'}</dd></div>` : ''}</dl>
    <p>${st.what}</p><p><b>${st.key}</b></p>`;
  drawStrokes();

  // 나머지 기술은 화면을 막지 않게 하나씩 계산해 겹쳐 그린다
  const id = ++job, rest = plain ? available().filter((k) => k !== S.stroke) : [];
  const key = `${S.serve}/${S.length}`;
  if (S.fitKey !== key) { S.fits = {}; S.fitKey = key; drawStrokes(); }
  const queue = available().filter((k) => !S.fits[k]).map((k) => () => { S.fits[k] = margin(S.serve, S.length, k); drawStrokes(); });
  for (const k of rest) queue.unshift(() => {
    const o = receive(S.serve, S.length, k);
    clip.tracks.push({ pts: o.out.pts.slice(0, (o.out.events[1]?.i ?? 9999) + 1), color: colorOf(o.out.pts[0]), label: STROKES[k].name, id: k, at: o.out.events[0].p });
    view3d.setTracks(clip.tracks);
  });
  const run = () => { if (id !== job || S.tab !== 'receive') return; queue.shift()?.(); if (queue.length) setTimeout(run, 16); };
  setTimeout(run, 30);
}

function updateLab() {
  job++;
  const all = Object.keys(LAB).map((k) => [k, lab(S.surface, k, S.rpm)]);
  const cur = all.find(([k]) => k === S.kind)[1];
  clip = {
    a: cur.before, b: cur.out.pts, n: cur.n, swing: [0, 0, 0], hitP: cur.hit.p, noRacket: S.surface === 'table',
    tracks: all.flatMap(([k, r]) => [
      ...(k === S.kind ? [{ pts: r.before, color: COLORS[k], on: true }] : []),
      { pts: r.out.pts, color: COLORS[k], on: k === S.kind, label: LAB[k].name, id: k, at: r.out.pts[Math.min(r.out.pts.length - 1, S.surface === 'table' ? 420 : 170)].p },
    ]),
  };
  const [h, p] = LAB_TEXT[S.surface][S.kind];
  $('lab-text').innerHTML = `<h3>${h}</h3><p>${p}</p>`;
  $('rpm-out').textContent = `${S.rpm.toLocaleString('ko-KR')} rpm`;
}

function update(restart = true) {
  const rec = S.tab === 'receive';
  $('p-receive').hidden = !rec; $('p-lab').hidden = rec;
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === S.tab));
  document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === S.view));
  chips($('lengths'), LENGTHS, S.length, (k) => set({ length: k }));
  chips($('serves'), SERVES, S.serve, (k) => set({ serve: k, read: '', tilt: 0 }), true);
  chips($('surfaces'), SURFACES, S.surface, (k) => set({ surface: k }));
  chips($('kinds'), LAB, S.kind, (k) => set({ kind: k }), true);
  $('read').innerHTML = Object.entries(SERVES).map(([k, v]) => `<option value="${k}">${v.name}${k === S.serve ? ' (정답)' : ''}</option>`).join('');
  $('read').value = S.read || S.serve;
  $('tilt').value = S.tilt; $('rpm').value = S.rpm;
  $('tilt-out').textContent = S.tilt ? `${Math.abs(S.tilt)}° ${S.tilt > 0 ? '더 열기' : '더 덮기'}` : '알맞게';
  $('reset').hidden = !S.tilt && (!S.read || S.read === S.serve);
  (rec ? updateReceive : updateLab)();
  view3d.setTracks(clip.tracks);
  if (restart) t = 0;
  $('play').textContent = S.playing ? '멈춤' : '재생';
  $('speed').textContent = { 1: '실제 속도', 0.2: '느리게', 0.06: '아주 느림' }[S.slow];
}
const set = (o, restart) => { Object.assign(S, o); update(restart); };

// 시간 t(ms)의 공과 라켓을 그린다
function draw(turn) {
  const na = clip.a.length - 1, total = na + clip.b.length - 1;
  const i = Math.min(Math.floor(t), total);
  const b = i < na ? clip.a[i] : clip.b[i - na], d = describe(b);
  const kind = d.kind;
  view3d.setBall(b, turn, COLORS[kind]);
  const tau = 0.06, move = tau * Math.tanh((t - na) / 1000 / tau);
  view3d.setRacket(add(clip.hitP, scale(clip.swing, move)), clip.n, !clip.noRacket && t > na - 260);
  $('spin-name').textContent = d.name; $('spin-name').style.color = COLORS[kind];
  $('spin-rpm').textContent = `${rpm(d.total)} rpm`;
  $('scrub').value = (t / total) * 1000;
  return { na, total };
}

function start(saved) {
  for (const k of Object.keys(S)) if (saved && k in saved) S[k] = saved[k];
  view3d = createScene($('gl'), $('labels'), (id) => set(S.tab === 'receive' ? { stroke: id } : { kind: id }));
  document.querySelector('nav').onclick = (e) => { const k = e.target.dataset.tab; if (k) set({ tab: k }); };
  $('strokes').onclick = (e) => { const b = e.target.closest('button'); if (b) { const k = b.dataset.k; set({ stroke: k }); $('strokes').querySelector(`[data-k="${k}"]`).focus({ preventScroll: true }); } };
  $('views').onclick = (e) => { const k = e.target.dataset.view; if (k) { S.view = k; view3d.setView(k); update(false); } };
  $('read').onchange = (e) => set({ read: e.target.value });
  $('tilt').oninput = (e) => set({ tilt: +e.target.value }, false);
  $('rpm').oninput = (e) => set({ rpm: +e.target.value }, false);
  $('reset').onclick = () => set({ read: '', tilt: 0 });
  $('play').onclick = () => set({ playing: !S.playing }, false);
  $('speed').onclick = () => set({ slow: { 1: 0.2, 0.2: 0.06, 0.06: 1 }[S.slow] }, false);
  $('scrub').oninput = (e) => { t = (e.target.value / 1000) * (clip.a.length + clip.b.length - 2); if (S.playing) set({ playing: false }, false); };
  update(); view3d.setView(S.view); $('loading').hidden = true;

  let last = performance.now(), hold = 0;
  const frame = (now) => {
    const dt = Math.max(0, Math.min(50, now - last)); last = now;
    const { na, total } = draw(S.playing ? (dt / 1000) * S.slow * 0.3 : 0);
    if (S.playing) {
      if (t >= total) { hold += dt; if (hold > 900) { t = 0; hold = 0; } }
      else t += dt * S.slow * (Math.abs(t - na) < 25 ? 0.35 : 1); // 맞는 순간은 더 천천히
    }
    view3d.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

try {
  if (hot?.ready) hot.ready(start); else start(hot?.data);
} catch (e) {
  $('loading').textContent = '이 기기에서 3D 화면을 열지 못했습니다. 다른 브라우저로 열어 주세요.';
  console.error(e);
}
