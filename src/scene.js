// 3D 화면. 계산은 하지 않고, 받은 궤적을 그리기만 한다.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TABLE, R } from './physics.js';

export const COLORS = { top: '#ff9a3c', back: '#4fd0ff', side: '#f2ee4e', sidetop: '#ffc93a', sideback: '#6fe8b4', none: '#ffffff', knuckle: '#ffffff', drill: '#ff86d6' };
const BALL = 1.6; // 보기 쉽게 확대
const V = (a) => new THREE.Vector3(...a);
const VIEWS = {
  free: [[1.6, 1.3, 2.55], [0.02, -0.12, 0.12]],
  me: [[0, 0.62, 3.1], [0, 0.05, -0.2]],
  side: [[3.5, 0.42, 0.05], [0, 0.1, 0.05]],
  top: [[0, 4.1, 0.02], [0, 0, 0]],
};

function ballTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#e2471d'; g.fillRect(0, 0, 64, 128); g.fillRect(128, 0, 64, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createScene(canvas, labelBox, onPick) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true;
  gl.autoClear = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#4a1220');
  scene.fog = new THREE.Fog('#4a1220', 6, 14);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 40);
  const orbit = new OrbitControls(cam, canvas);
  orbit.enablePan = false; orbit.minDistance = 1; orbit.maxDistance = 9; orbit.maxPolarAngle = 1.62;

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
  const box = (w, h, d, m, p) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(...p); scene.add(b); return b; };
  scene.add(new THREE.HemisphereLight('#fff1ea', '#7a2436', 1.7));
  const sun = new THREE.DirectionalLight('#fff', 2.2);
  sun.position.set(0.6, 4, 0.8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2.4, near: 1, far: 7 });
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat('#8e2a3e'));
  floor.rotation.x = -Math.PI / 2; floor.position.y = TABLE.floor; floor.receiveShadow = true; scene.add(floor);
  const W = TABLE.halfW * 2, L = TABLE.halfL * 2;
  const top = box(W, 0.03, L, mat('#16508f'), [0, -0.015, 0]); top.receiveShadow = top.castShadow = true;
  const white = mat('#f4f6f8');
  for (const x of [-1, 1]) box(0.02, 0.001, L, white, [x * (W / 2 - 0.01), 0.0008, 0]).receiveShadow = true;
  for (const z of [-1, 1]) box(W, 0.001, 0.02, white, [0, 0.0008, z * (L / 2 - 0.01)]).receiveShadow = true;
  box(0.004, 0.001, L, white, [0, 0.0008, 0]);
  const dark = mat('#20242c');
  for (const x of [-0.6, 0.6]) for (const z of [-1, 1]) box(0.05, 0.73, 0.05, dark, [x, -0.395, z]);
  box(1.83, 0.138, 0.004, mat('#0d1116', { transparent: true, opacity: 0.5 }), [0, 0.069, 0]);
  box(1.83, 0.0145, 0.008, white, [0, 0.1452, 0]);
  for (const x of [-0.915, 0.915]) box(0.015, 0.1525, 0.02, dark, [x, 0.076, 0]);

  // 라켓: 로컬 +z 가 타구면
  const racket = new THREE.Group();
  const disc = (h, z, m) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, h, 40), m); d.rotation.x = Math.PI / 2; d.position.z = z; d.castShadow = true; racket.add(d); };
  disc(0.007, 0, mat('#d9ab6d')); const rubber = [mat('#16171a'), mat('#d8232f')];
  disc(0.004, 0.0055, rubber[0]); disc(0.004, -0.0055, rubber[1]);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.022), mat('#a8713a'));
  grip.position.y = -0.12; racket.add(grip); scene.add(racket);

  const tex = ballTexture();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R * BALL, 32, 20), mat('#fff', { map: tex, roughness: 0.4 }));
  ball.castShadow = true; scene.add(ball);

  // 오른쪽 위: 확대한 공 + 회전 화살표
  const inset = new THREE.Scene();
  inset.add(new THREE.HemisphereLight('#fff', '#a0606c', 2.6));
  const icam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  const big = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat('#fff', { map: tex }));
  inset.add(big);
  const arrow = new THREE.Group(); // 로컬 +z 둘레로 돈다
  const amat = new THREE.MeshBasicMaterial({ color: '#fff' });
  arrow.add(new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.06, 10, 60, 4.6), amat));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 20), amat);
  cone.position.set(1.28 * Math.cos(4.68), 1.28 * Math.sin(4.68), 0); cone.rotation.z = 4.68; arrow.add(cone);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3, 10), amat);
  axis.rotation.x = Math.PI / 2; arrow.add(axis); inset.add(arrow);

  let tracks = new THREE.Group(), labels = [], size = [1, 1], view = 'free';
  scene.add(tracks);

  // list: [{pts, color, on, label, id, at}]
  function setTracks(list) {
    scene.remove(tracks);
    tracks.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    tracks = new THREE.Group();
    labelBox.textContent = ''; labels = [];
    for (const t of list) {
      const ps = t.pts.filter((_, i) => i % 10 === 0 || i === t.pts.length - 1).map((q) => V(q.p));
      if (ps.length > 1) {
        const curve = new THREE.CurvePath();
        for (let i = 1; i < ps.length; i++) curve.add(new THREE.LineCurve3(ps[i - 1], ps[i]));
        const m = new THREE.Mesh(new THREE.TubeGeometry(curve, ps.length * 2, t.on ? 0.0085 : 0.004, 6),
          new THREE.MeshBasicMaterial({ color: t.color, transparent: true, opacity: t.on ? 0.95 : 0.5, fog: false }));
        tracks.add(m);
      }
      for (const e of t.marks ?? []) {
        const r = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.034, 28), new THREE.MeshBasicMaterial({ color: t.color, transparent: true, opacity: t.on ? 1 : 0.5 }));
        r.rotation.x = -Math.PI / 2; r.position.set(e[0], 0.003, e[2]); tracks.add(r);
      }
      if (t.label) {
        const b = document.createElement('button');
        b.textContent = t.label; b.setAttribute('aria-pressed', !!t.on);
        if (!t.on) b.style.color = t.color;
        b.onclick = () => onPick(t.id);
        labelBox.append(b); labels.push({ b, p: V(t.at), w: b.offsetWidth });
      }
    }
    scene.add(tracks);
  }

  function setView(name) {
    view = name;
    const [p, t] = VIEWS[name].map(V), a = size[0] / size[1];
    if (name === 'free' && a < 1) { p.y += 0.24; t.y += 0.24; } // 좁은 화면: 위쪽 회전 표시와 겹치지 않게 내린다
    const fit = name === 'side' ? Math.max(1, 1.5 / a) : name === 'top' ? Math.max(1, 0.85 / a) : Math.max(1, 1.12 / a);
    cam.position.copy(p.sub(t).multiplyScalar(fit).add(t));
    orbit.target.copy(t); orbit.update();
  }

  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    size = [w, h]; gl.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix(); setView(view);
  }).observe(canvas);

  function setRacket(p, n, hand, visible) {
    racket.visible = visible;
    if (!visible) return;
    const z = V(n), up = V([hand === 'F' ? 0.72 : -0.72, 0.1, -0.68]); // 라켓 끝: 오른손 포핸드는 오른쪽, 백핸드는 왼쪽
    rubber[0].color.set(hand === 'F' ? '#d8232f' : '#16171a'); rubber[1].color.set(hand === 'F' ? '#16171a' : '#d8232f');
    const y = up.sub(z.clone().multiplyScalar(up.dot(z))).normalize();
    racket.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
    racket.position.copy(V(p)).addScaledVector(z, -(R * BALL + 0.008));
    racket.position.y = Math.max(racket.position.y, 0.035);
  }

  const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), tmp = new THREE.Vector3();
  function setBall(b, turn, color) {
    ball.position.set(...b.p);
    const w = V(b.w), s = w.length();
    arrow.visible = s > 45;
    if (s > 1) {
      w.divideScalar(s);
      ball.quaternion.premultiply(q.setFromAxisAngle(w, s * turn)); big.quaternion.copy(ball.quaternion);
      arrow.quaternion.setFromUnitVectors(Z, w);
    }
    amat.color.set(color);
  }

  function render() {
    orbit.update();
    const [w, h] = size;
    gl.setScissorTest(false); gl.setViewport(0, 0, w, h); gl.clear(); gl.render(scene, cam);
    icam.position.copy(cam.position).sub(orbit.target).setLength(7.2); icam.up.copy(cam.up); icam.lookAt(0, 0, 0);
    const k = w < 600 ? 74 : 112, ix = w - 72 - k / 2, iy = h - k - (w < 600 ? 2 : 10); // 확대한 공의 크기와 자리
    gl.setViewport(ix, iy, k, k); gl.setScissor(ix, iy, k, k); gl.setScissorTest(true);
    gl.clearDepth(); gl.render(inset, icam);

    const put = labels.map((l) => { tmp.copy(l.p).project(cam); return { l, x: ((tmp.x + 1) / 2) * w, y: ((1 - tmp.y) / 2) * h }; }).sort((a, b) => a.y - b.y);
    const done = (w < 600 ? [74, 92] : [120, 142]).map((y) => ({ x: w - 124, y, w: 124 })); // 회전 표시 자리는 비워 둔다
    for (const o of put) {
      let x = Math.min(Math.max(o.x + 8, 4), w - o.l.w - 4), y = Math.max(o.y - 26, 52);
      for (const d of done) if (Math.abs(d.y - y) < 23 && x < d.x + d.w + 3 && d.x < x + o.l.w + 3) y = d.y + 23;
      done.push({ x, y, w: o.l.w });
      o.l.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }
  return { setTracks, setView, setRacket, setBall, render };
}
