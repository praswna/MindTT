// AI 상대 — read-evaluate-choose. 옛 170줄 enum 트리 대체.
// AI 는 같은 물리 함수로 들어온 스핀을 "읽고" 모든 적법 샷을 점수화한 뒤 선택한다.

import { makeBall, makeSpin } from '../engine/types.js';
import { strokeSuccessProbability } from '../engine/physics.js';
import { legalStrokes, expectedReward } from '../engine/match.js';
import { SERVES } from '../engine/serves.js';

export const DIFFICULTY = {
  EASY:   { ko: '초급', skill: 0.78, aggression: 0.25, temp: 0.30, misread: 0.30 },
  NORMAL: { ko: '중급', skill: 0.94, aggression: 0.50, temp: 0.11, misread: 0.07 },
  HARD:   { ko: '고급', skill: 0.98, aggression: 0.65, temp: 0.10, misread: 0.04 },
};

function softmaxPick(scored, rng, temp) {
  const max = Math.max(...scored.map((s) => s.util));
  const weights = scored.map((s) => Math.exp((s.util - max) / Math.max(0.05, temp)));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let i = 0; i < scored.length; i++) {
    r -= weights[i];
    if (r <= 0) return scored[i];
  }
  return scored[scored.length - 1];
}

// 스핀 부호 오판: tb 를 반대로 읽은 가짜 공으로 재점수화 → 잘못된 라켓각 샷 선택
function misreadBall(ball) {
  return makeBall({ ...ball, spin: makeSpin(-ball.spin.tb, -ball.spin.lr) });
}

// AI 가 칠 샷 선택. preset = DIFFICULTY 항목.
export function chooseAiStroke(ball, preset, rng) {
  const { skill, aggression, temp, misread } = preset;
  const misreading = rng() < misread;
  const readBall = misreading ? misreadBall(ball) : ball;

  const legal = legalStrokes(ball);
  const pool = legal.length ? legal : [{ id: 'BLOCK' }]; // 안전망
  const scored = pool.map((s) => {
    const p = strokeSuccessProbability(readBall, s, { skill }); // 오판 시 잘못된 기대
    const reward = expectedReward(ball, s);
    const util = p * (1 - aggression) + p * reward * aggression;
    return { stroke: s, p, util };
  });
  return softmaxPick(scored, rng, temp).stroke;
}

// AI 서브 선택. 난이도 높을수록 까다로운(복합/긴 빠른) 서브 비중↑.
export function chooseAiServe(preset, rng) {
  const trickyIds = ['S_SHORT_SIDEB', 'S_SHORT_SIDET', 'S_LONG_FAST', 'S_SHORT_KNUCK', 'S_SHORT_BACK'];
  const bias = preset.aggression;
  const weights = SERVES.map((s) => (trickyIds.includes(s.id) ? 1 + bias * 2.5 : 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let i = 0; i < SERVES.length; i++) {
    r -= weights[i];
    if (r <= 0) return SERVES[i];
  }
  return SERVES[0];
}

// AI 배치(lane): 공격은 넓은 각, 수비는 가운데 근처. 0..1
export function chooseAiPlacement(stroke, rng) {
  if (stroke.kind === 'ATTACK') return rng() < 0.5 ? 0.12 + rng() * 0.18 : 0.7 + rng() * 0.18;
  return 0.35 + rng() * 0.3;
}
