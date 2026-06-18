// 서브 정의 — 각 서브는 초기 ball 상태(연속 스핀 + depth/height) 생성용 데이터.
// col 은 12칸 그리드 UI 배치용 (0=하회전 계열, 1=상회전 계열, 2=횡회전, 3=너클).
// spin: [tb, lr] RPM. short = depth<0.35, long = depth>0.7.

import { makeBall, makeSpin } from './types.js';

export const SERVES = [
  { id: 'S_SHORT_BACK',  ko: '짧은 하회전', col: 0, spin: [-2900, 0],    depth: 0.20, height: 0.20, speed: 30 },
  { id: 'S_LONG_BACK',   ko: '긴 하회전',   col: 0, spin: [-3000, 0],    depth: 0.90, height: 0.25, speed: 42 },
  { id: 'S_SHORT_SIDEB', ko: '짧은 횡하',   col: 0, spin: [-2000, 2200], depth: 0.22, height: 0.20, speed: 32 },
  { id: 'S_LONG_SIDEB',  ko: '긴 횡하',     col: 0, spin: [-2100, 2400], depth: 0.88, height: 0.30, speed: 44 },
  { id: 'S_SHORT_TOP',   ko: '짧은 상회전', col: 1, spin: [2200, 0],     depth: 0.25, height: 0.25, speed: 40 },
  { id: 'S_LONG_FAST',   ko: '긴 빠른 상',  col: 1, spin: [2700, 0],     depth: 0.95, height: 0.30, speed: 72 },
  { id: 'S_SHORT_SIDET', ko: '짧은 횡상',   col: 1, spin: [1800, 2200],  depth: 0.24, height: 0.25, speed: 38 },
  { id: 'S_LONG_SIDET',  ko: '긴 횡상',     col: 1, spin: [2000, 2400],  depth: 0.90, height: 0.30, speed: 54 },
  { id: 'S_SHORT_SIDE',  ko: '짧은 횡회전', col: 2, spin: [0, 2600],     depth: 0.23, height: 0.22, speed: 34 },
  { id: 'S_LONG_SIDE',   ko: '긴 횡회전',   col: 2, spin: [0, 2800],     depth: 0.90, height: 0.30, speed: 50 },
  { id: 'S_SHORT_KNUCK', ko: '짧은 너클',   col: 3, spin: [0, 0],        depth: 0.22, height: 0.22, speed: 30, knuckle: true },
  { id: 'S_LONG_KNUCK',  ko: '긴 너클',     col: 3, spin: [0, 0],        depth: 0.92, height: 0.30, speed: 40, knuckle: true },
];

export const SERVE_BY_ID = Object.fromEntries(SERVES.map((s) => [s.id, s]));

// 서브 → 리시버에게 도달하는 공 (server 가 친 쪽)
export function serveToBall(serve, server, lane = 0.5) {
  return makeBall({
    spin: makeSpin(serve.spin[0], serve.spin[1]),
    speed: serve.speed,
    depth: serve.depth,
    height: serve.height,
    lane,
    owner: server === 'PLAYER' ? 'OPPONENT' : 'PLAYER',
    from: { lane, depth: 0 },
    tag: serve.knuckle ? 'KNUCKLE' : 'SERVE',
  });
}
