// 경기 규칙 + 샷 적법성/평가 — 순수 함수.

import { other } from './types.js';
import { STROKE_LIST } from './strokes.js';
import { windowTerm } from './physics.js';

// ── 11점제 / 듀스 / 2서브 교대 ──
export function nextServer({ pPoints, oPoints, startServer }) {
  const total = pPoints + oPoints;
  const deuce = pPoints >= 10 && oPoints >= 10;
  const block = deuce ? total : Math.floor(total / 2);
  return block % 2 === 0 ? startServer : other(startServer);
}

export function isGameOver(p, o, target = 11) {
  return (p >= target || o >= target) && Math.abs(p - o) >= 2;
}

// ── 적법 샷: depth/height 윈도우가 가망 없는(≈0) 샷은 제외 ──
export function legalStrokes(ball, { threshold = 0.25 } = {}) {
  return STROKE_LIST.filter((s) => {
    const d = windowTerm(ball.depth, s.idealDepth);
    const h = windowTerm(ball.height, s.idealHeight);
    return d * h >= threshold;
  });
}

// AI 보상 추정: 뜬공 스매시·깊은 공 공격은 높은 보상, 무리한 짧은 공 공격은 페널티.
export function expectedReward(ball, stroke) {
  let r = 0.4;
  if (stroke.kill && ball.height > 0.6) r = 1.0;          // 확실한 결정타
  else if (stroke.kind === 'ATTACK') r = 0.55 + stroke.power * 0.35;
  else r = 0.25;                                            // 수비는 낮은 보상
  // 낮고 짧은 공에 큰 스윙은 위험 → 보상 가치 하향
  if (ball.depth < 0.35 && stroke.power > 0.7) r *= 0.5;
  return r;
}
