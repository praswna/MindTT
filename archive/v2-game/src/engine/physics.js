// 스핀 물리 엔진 — 순수 함수. 성공률/나가는 스핀이 lookup 이 아니라 물리 항에서 창발.

import { SPIN_MAX, clamp, makeSpin } from './types.js';

// 정규화 헬퍼 (RPM → ~[-1.4, 1.4])
const norm = (rpm) => clamp(rpm / SPIN_MAX, -1.4, 1.4);

// 구간 [lo,hi] 안이면 1.0, 밖이면 구간폭 기준으로 선형 감쇠
export function windowTerm(v, [lo, hi]) {
  if (v >= lo && v <= hi) return 1.0;
  const w = Math.max(0.2, hi - lo);
  const d = v < lo ? lo - v : v - hi;
  return clamp(1 - (d / w) * 0.9, 0.1, 1.0);
}

// 나가는 스핀 = 들어온 스핀 * 전달계수(부호로 반전) + 샷 자체 스핀
// 실제 회전 상한(~5700 RPM = 0.95)으로 클램프 — 다음 타구자가 라켓각으로 대응 가능한 범위.
export function computeOutgoingSpin(spin, stroke) {
  const inTb = norm(spin.tb);
  const inLr = norm(spin.lr);
  const outTbN = inTb * stroke.tbTransfer + (stroke.addTb ?? 0);
  const outLrN = inLr * stroke.lrTransfer + (stroke.addLr ?? 0);
  return makeSpin(
    clamp(outTbN, -0.82, 0.82) * SPIN_MAX,
    clamp(outLrN, -0.82, 0.82) * SPIN_MAX,
  );
}

// 각 적합성 항을 개별 반환 (실패 원인 분류 및 UI 디버그용)
export function successTerms(ball, stroke, { skill = 1.0 } = {}) {
  const inTb = norm(ball.spin.tb);
  const inLr = norm(ball.spin.lr);

  // (A) 스핀 적합성: 들어온 tb 가 요구하는 라켓각 demandAngle 과 실제 racketAngle 불일치.
  // 하회전(inTb<0) → 열린 라켓(+) 요구, 상회전(inTb>0) → 닫힌 라켓(-) 요구.
  // demandAngle 은 라켓이 실제로 만들 수 있는 범위로 제한(아주 강한 회전도 숙련자는 대응 가능).
  const demandAngle = clamp(-inTb, -0.8, 0.8);
  const angleMismatch = Math.abs(stroke.racketAngle - demandAngle);
  const spinTerm = clamp(1 - 0.7 * angleMismatch, 0.05, 1.0);

  // (B) 스핀 의도 일치: idealTb 근접도, 스핀량으로 가중 (무회전 공은 신경 안 씀)
  const intentMiss = Math.abs(inTb - stroke.idealTb) * Math.min(1, Math.abs(inTb) + 0.3);
  const intentTerm = clamp(1 - 0.32 * intentMiss, 0.35, 1.0);

  // (C) 깊이/높이 적합 구간
  const depthTerm = windowTerm(ball.depth, stroke.idealDepth);
  const heightTerm = windowTerm(ball.height, stroke.idealHeight);

  // (D) 속도/타이밍: 빠른 공이 수비·큰 스윙 불리
  const overSpeed = clamp((ball.speed - 50) / 55, -0.3, 1);
  const speedTerm = clamp(1 - overSpeed * (stroke.speedSensitivity ?? 0.25), 0.1, 1.1);

  // (E) 횡회전 드리프트: 미보정 횡회전이 방향을 끌어당김
  const sideTerm = clamp(1 - Math.abs(inLr) * stroke.sidePenalty * 0.7, 0.2, 1.0);

  // (F) 너클 불확실성: 총스핀≈0 이면 변동/리스크 증가
  const totalSpin = Math.hypot(inTb, inLr);
  const knuckleTerm = ball.tag === 'KNUCKLE' || totalSpin < 0.12 ? 0.9 : 1.0;

  return { spinTerm, intentTerm, depthTerm, heightTerm, speedTerm, sideTerm, knuckleTerm, skill };
}

// 성공 확률 0..1 — 모든 적합성 항의 곱
export function strokeSuccessProbability(ball, stroke, opts = {}) {
  const t = successTerms(ball, stroke, opts);
  const raw = (1 - stroke.baseRisk)
    * t.spinTerm * t.intentTerm * t.depthTerm * t.heightTerm
    * t.speedTerm * t.sideTerm * t.knuckleTerm;
  return clamp(raw * t.skill, 0.03, 0.97);
}
