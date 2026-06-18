// 핵심 타입/상수 — 순수 모듈 (React 의존 없음)

export const SPIN_MAX = 6000;   // RPM → 정규화 1.0 기준
export const MAX_SPEED = 100;   // km/h 상한

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const other = (owner) => (owner === 'PLAYER' ? 'OPPONENT' : 'PLAYER');

// 연속 스핀 벡터. tb>0 상회전, tb<0 하회전. lr>0 / lr<0 좌우 횡회전. (원시 RPM)
export const makeSpin = (tb = 0, lr = 0) => ({ tb, lr });

// 비행 중인 공이 다음 타구자에게 도달한 상태
export const makeBall = ({
  spin = makeSpin(0, 0),
  speed = 45,            // km/h
  depth = 0.5,           // 0 = 네트 앞 매우 짧음 … 1 = 엔드라인 깊음
  height = 0.4,          // 0 = 네트 이하(들어올려야) … 1 = 높은 뜬공(스매시 높이)
  side = 'BH',           // 'FH' | 'BH'
  lane = 0.5,            // 0..1 가로 위치
  owner = 'PLAYER',      // 이 공을 쳐야 하는 쪽
  from = null,           // 직전 접점 { lane, depth } — 경로 화살표용
  tag = null,            // 'SERVE' | 'KILL' | 'KNUCKLE' 등 표시 힌트
} = {}) => ({ spin, speed, depth, height, side, lane, owner, from, tag });

// 스핀 벡터의 총 크기(정규화) 및 RPM
export const spinMagnitude = (spin) => Math.hypot(spin.tb, spin.lr);
export const spinMagNorm = (spin) => Math.hypot(spin.tb, spin.lr) / SPIN_MAX;
